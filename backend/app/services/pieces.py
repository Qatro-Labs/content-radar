"""Pieza lista para publicar escrita a partir de un brief guardado, cacheada en `llm_evaluations`.

La usa `POST /editorial/briefs/{id}/piece`. El brief ya pasó su comprobación de evidencia; la pieza
pasa la suya (`intelligence/pieces.py`) antes de devolverse, y solo se cachea lo que la supera.
"""

import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.collectors.usage import UsageMeter
from app.editorial.briefs import BrandContext, request_text
from app.editorial.evaluator import EvaluationError
from app.editorial.pieces import (
    PROMPT_VERSION,
    PieceEvidence,
    PieceInput,
    PieceOutput,
    PieceWriter,
    piece_cache_key,
)
from app.intelligence.explanation import known_numbers
from app.intelligence.pieces import CheckedPiece, PieceBlockParts, PieceParts, check_piece
from app.schemas.cost import Provider
from app.schemas.editorial import BriefFormat, BriefPiece, BriefPlatform, PieceBlock, SavedBrief
from app.services.costs import record_meter
from app.services.editorial import brand_texts, load_brand
from app.services.llm_cache import load_cached, save_results
from app.services.user_briefs import get_brief

log = structlog.get_logger()

EDITORIAL_PIECE_OPERATION = "editorial_piece"
# Donde no se publican hashtags: un correo o un artículo.
NO_HASHTAG_PLATFORMS = {BriefPlatform.NEWSLETTER}
NO_HASHTAG_FORMATS = {BriefFormat.ARTICLE}


class PieceError(Exception):
    """Con un mensaje para mostrar a la persona."""


class PieceBriefNotFound(PieceError):
    pass


class PieceUnavailable(PieceError):
    pass


class PieceFailed(PieceError):
    pass


def piece_input(saved: SavedBrief, brand: BrandContext | None, attempt: int) -> PieceInput:
    b = saved.brief
    platform, goal, fmt = request_text(b.platform, b.goal, b.format)
    return PieceInput(
        platform=platform,
        goal=goal,
        format=fmt,
        topic=b.topic,
        recommendation=b.recommendation_reason or b.recommendation.value,
        angle=b.angle,
        hook=b.hook,
        structure=list(b.structure),
        key_points=[(p.text, [str(u) for u in p.evidence_urls]) for p in b.key_points],
        why_it_fits=b.why_it_fits,
        limitations=list(b.limitations),
        evidence=[PieceEvidence(str(e.url), e.source, e.title) for e in b.evidence],
        brand=brand,
        attempt=attempt,
    )


def _known_texts(piece: PieceInput) -> list[str]:
    texts = [
        piece.topic,
        piece.recommendation,
        piece.angle,
        piece.hook or "",
        piece.why_it_fits or "",
    ]
    texts += [*piece.structure, *piece.limitations, *(text for text, _ in piece.key_points)]
    texts += [e.title for e in piece.evidence]
    if piece.brand is not None:
        texts += brand_texts(piece.brand)
    return texts


def _check(saved: SavedBrief, piece: PieceInput, output: PieceOutput) -> CheckedPiece | None:
    parts = PieceParts(
        title=output.title,
        blocks=[PieceBlockParts(b.label, b.text, b.on_screen) for b in output.blocks],
        caption=output.caption,
        hashtags=output.hashtags,
        sources=output.sources,
    )
    b = saved.brief
    with_hashtags = b.platform not in NO_HASHTAG_PLATFORMS and b.format not in NO_HASHTAG_FORMATS
    return check_piece(
        parts,
        sent_urls={e.url for e in piece.evidence},
        numbers=known_numbers(_known_texts(piece)),
        with_hashtags=with_hashtags,
    )


async def write_piece(
    session: AsyncSession,
    *,
    workspace_id: int,
    brief_id: int,
    attempt: int,
    writer: PieceWriter | None,
) -> BriefPiece:
    """`PieceError` con un mensaje para mostrar si no hay pieza que dar."""
    if writer is None:
        raise PieceUnavailable("Las piezas no están disponibles: falta configurar el LLM")
    saved = await get_brief(session, workspace_id, brief_id)
    if saved is None:
        raise PieceBriefNotFound("Brief no encontrado")
    piece = piece_input(saved, await load_brand(session), attempt)
    key = piece_cache_key(piece, writer.model)
    meter = UsageMeter()
    try:
        checked, model = await _written(session, saved, piece, key, writer, meter)
    finally:
        # El LLM cobra aunque la pieza no supere la comprobación.
        if meter.counts:
            await record_meter(session, meter)
    return _to_piece(saved, attempt, checked, model)


async def _written(
    session: AsyncSession,
    saved: SavedBrief,
    piece: PieceInput,
    key: str,
    writer: PieceWriter,
    meter: UsageMeter,
) -> tuple[CheckedPiece, str]:
    if cached := (await load_cached(session, [key], PieceOutput)).get(key):
        checked = _check(saved, piece, cached)
        if checked is not None:
            return checked, writer.model
    try:
        result = await writer.write(piece)
    except EvaluationError as e:
        log.warning("llm_piece_failed", brief_id=saved.id, error=str(e))
        raise PieceFailed("No se pudo escribir la pieza; inténtalo de nuevo") from e
    meter.add(
        Provider.LLM_DRAFT,
        EDITORIAL_PIECE_OPERATION,
        units=result.input_tokens,
        output_units=result.output_tokens,
    )
    checked = _check(saved, piece, result.output)
    if checked is None:
        log.warning("piece_check_failed", brief_id=saved.id, blocks=len(result.output.blocks))
        raise PieceFailed("La pieza escrita no superó la comprobación de evidencia")
    # Solo se cachea lo que pasó la comprobación: una pieza rechazada se puede volver a pedir.
    await save_results(
        session,
        {key: result},
        operation=EDITORIAL_PIECE_OPERATION,
        prompt_version=PROMPT_VERSION,
        opportunity_ids={key: saved.brief.opportunity_id},
        requested_model=writer.model,
    )
    return checked, result.model


def _to_piece(saved: SavedBrief, attempt: int, checked: CheckedPiece, model: str) -> BriefPiece:
    return BriefPiece.model_validate(
        {
            "brief_id": saved.id,
            "attempt": attempt,
            "platform": saved.brief.platform,
            "format": saved.brief.format,
            "title": checked.title,
            "blocks": [
                PieceBlock(label=b.label, text=b.text, on_screen=b.on_screen)
                for b in checked.blocks
            ],
            "caption": checked.caption,
            "hashtags": checked.hashtags,
            "sources": checked.sources,
            "notes": checked.notes,
            "model": model,
        }
    )
