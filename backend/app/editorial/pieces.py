"""Entrada y salida de la pieza escrita a partir de un brief guardado
(`POST /editorial/briefs/{id}/piece`).

Como en `briefs.py`, el brief, la evidencia y el perfil de marca van solo en el mensaje del usuario,
escapados y delimitados (regla 6): el brief lo escribió un LLM a partir de texto de Internet.
"""

import asyncio
import hashlib
import json
from dataclasses import asdict, dataclass
from functools import lru_cache
from pathlib import Path
from typing import Protocol

from anthropic import AsyncAnthropic
from pydantic import BaseModel

from app.core.config import Settings
from app.editorial.audience import escape
from app.editorial.briefs import BrandContext, brand_block
from app.editorial.evaluator import LLM_CONCURRENCY, LlmResult, StructuredLlm

PROMPTS_DIR = Path(__file__).resolve().parent / "prompts"
PROMPT_VERSION = 1
PROMPT_FILE = PROMPTS_DIR / f"editorial_piece.v{PROMPT_VERSION}.md"


class PieceBlockOutput(BaseModel):
    label: str
    text: str
    on_screen: str | None


class PieceOutput(BaseModel):
    # Las fuentes primero: el modelo elige en qué se apoya antes de escribir.
    sources: list[str]
    title: str | None
    blocks: list[PieceBlockOutput]
    caption: str | None
    hashtags: list[str]


@dataclass(frozen=True)
class PieceEvidence:
    url: str
    source: str
    title: str


@dataclass(frozen=True)
class PieceInput:
    platform: str
    goal: str
    format: str
    topic: str
    recommendation: str
    angle: str
    hook: str | None
    structure: list[str]
    key_points: list[tuple[str, list[str]]]
    why_it_fits: str | None
    limitations: list[str]
    evidence: list[PieceEvidence]
    brand: BrandContext | None
    attempt: int  # solo en la clave de caché: otro número da otra redacción


@lru_cache
def system_prompt() -> str:
    return PROMPT_FILE.read_text(encoding="utf-8")


def _lines(items: list[str]) -> str:
    return "\n".join(f"- {escape(item)}" for item in items) or "- (ninguno)"


def brief_block(piece: PieceInput) -> str:
    points = "\n".join(
        f"- {escape(text)} [{', '.join(escape(u) for u in urls)}]"
        for text, urls in piece.key_points
    )
    return (
        "<brief>\n"
        f"Tema: {escape(piece.topic)}\n"
        f"Recomendación del radar: {escape(piece.recommendation)}\n"
        f"Ángulo: {escape(piece.angle)}\n"
        f"Gancho: {escape(piece.hook or '(sin gancho comprobado)')}\n"
        f"Estructura:\n{_lines(piece.structure)}\n"
        f"Datos que cuenta la pieza:\n{points}\n"
        f"Por qué encaja: {escape(piece.why_it_fits or '(sin comprobar)')}\n"
        f"Lo que no se pudo comprobar:\n{_lines(piece.limitations)}\n"
        "</brief>\n"
    )


def evidence_line(index: int, e: PieceEvidence) -> str:
    return (
        f'<evidence id="{index}" url="{escape(e.url)}" source="{escape(e.source)}">'
        f"<title>{escape(e.title)}</title></evidence>"
    )


def user_message(piece: PieceInput) -> str:
    evidence = "\n".join(evidence_line(i, e) for i, e in enumerate(piece.evidence, start=1))
    return (
        f"<request>\nPlataforma: {piece.platform}\nObjetivo: {piece.goal}\n"
        f"Formato: {piece.format}\n</request>\n"
        f"{brand_block(piece.brand)}{brief_block(piece)}{evidence}"
    )


def piece_cache_key(piece: PieceInput, model: str) -> str:
    payload = {
        "input": asdict(piece),
        "prompt_version": PROMPT_VERSION,
        "prompt_sha256": hashlib.sha256(system_prompt().encode("utf-8")).hexdigest(),
        "model": model,
    }
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


PieceResult = LlmResult[PieceOutput]


class PieceWriter(Protocol):
    model: str

    async def write(self, piece: PieceInput) -> PieceResult: ...


class AnthropicPieceWriter:
    def __init__(self, llm: StructuredLlm, model: str) -> None:
        self._llm = llm
        self.model = model

    async def write(self, piece: PieceInput) -> PieceResult:
        return await self._llm.complete(
            system=system_prompt(), user=user_message(piece), output_type=PieceOutput
        )


def draft_model(settings: Settings) -> str:
    return settings.llm_draft_model or settings.llm_model


def build_piece_writer(settings: Settings) -> PieceWriter | None:
    model = draft_model(settings)
    if not settings.llm_api_key or not model:
        return None
    client = AsyncAnthropic(api_key=settings.llm_api_key)
    return AnthropicPieceWriter(
        StructuredLlm(client, model, asyncio.Semaphore(LLM_CONCURRENCY)), model
    )
