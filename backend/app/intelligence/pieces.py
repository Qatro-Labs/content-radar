"""Comprobación de la pieza que redacta el LLM a partir de un brief (regla 3: nunca inventar datos).

Como en `briefs.py`, una cifra que no está en el brief, el perfil o la evidencia no se publica. Aquí
se quita la frase que la trae, no la pieza entera: el resto del texto sigue sirviendo, y la nota
avisa de que hay que revisarlo.
"""

import html
import re
from collections.abc import Set
from dataclasses import dataclass

from app.intelligence.explanation import numbers_supported

# Fin de frase seguido de espacio. Sin lookbehind de longitud variable: basta con el signo.
SENTENCE_BREAK = re.compile(r"(?<=[.!?…])\s+")
MAX_HASHTAGS = 5
NUMBERS_DROPPED_NOTE = (
    "Se quitaron {count} frases con cifras que no están en el brief ni en sus fuentes: revisa que "
    "la pieza se siga entendiendo."
)
NUMBER_DROPPED_NOTE = (
    "Se quitó una frase con una cifra que no está en el brief ni en sus fuentes: revisa que la "
    "pieza se siga entendiendo."
)
TITLE_DROPPED_NOTE = (
    "Se quitó el título: traía una cifra que no está en el brief ni en sus fuentes."
)


@dataclass(frozen=True)
class PieceBlockParts:
    label: str
    text: str
    on_screen: str | None


@dataclass(frozen=True)
class PieceParts:
    title: str | None
    blocks: list[PieceBlockParts]
    caption: str | None
    hashtags: list[str]
    sources: list[str]


@dataclass(frozen=True)
class CheckedPiece:
    title: str | None
    blocks: list[PieceBlockParts]
    caption: str | None
    hashtags: list[str]
    sources: list[str]
    notes: list[str]


def _supported(text: str, numbers: Set[str]) -> tuple[str, int]:
    """El texto sin las frases que traen cifras no observadas, y cuántas se quitaron."""
    sentences = [s for s in SENTENCE_BREAK.split(text.strip()) if s]
    kept = [s for s in sentences if numbers_supported(s, numbers)]
    return " ".join(kept), len(sentences) - len(kept)


def dropped_note(count: int) -> str:
    return NUMBER_DROPPED_NOTE if count == 1 else NUMBERS_DROPPED_NOTE.format(count=count)


def _clean_hashtags(tags: list[str]) -> list[str]:
    cleaned = ("".join(t.lstrip("#").split()) for t in tags)
    return list(dict.fromkeys(t for t in cleaned if t))[:MAX_HASHTAGS]


def check_piece(
    draft: PieceParts, *, sent_urls: Set[str], numbers: Set[str], with_hashtags: bool
) -> CheckedPiece | None:
    """None si no queda ningún bloque con texto."""
    dropped = 0
    blocks: list[PieceBlockParts] = []
    for b in draft.blocks:
        text, removed = _supported(b.text, numbers)
        on_screen = b.on_screen.strip() if b.on_screen else None
        if on_screen and not numbers_supported(on_screen, numbers):
            on_screen, removed = None, removed + 1
        dropped += removed
        if text:
            blocks.append(PieceBlockParts(b.label.strip(), text, on_screen or None))
    if not blocks:
        return None

    caption, removed = _supported(draft.caption or "", numbers)
    dropped += removed
    title = draft.title.strip() if draft.title else None
    notes = [dropped_note(dropped)] if dropped else []
    if title and not numbers_supported(title, numbers):
        title = None
        notes.append(TITLE_DROPPED_NOTE)
    sources = dict.fromkeys(html.unescape(u) for u in draft.sources)
    return CheckedPiece(
        title=title or None,
        blocks=blocks,
        caption=caption or None,
        hashtags=_clean_hashtags(draft.hashtags) if with_hashtags else [],
        sources=[u for u in sources if u in sent_urls],
        notes=notes,
    )
