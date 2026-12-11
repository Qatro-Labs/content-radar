"""Contrato del brief editorial (`POST /editorial/brief`): lo consume la vista Create.

Cambiarlo rompe el trabajo de los demás: avisar en el canal antes. La petición solo lleva opciones
cerradas: no hay texto libre del usuario que llegue al LLM, y los briefs que se publican quedan
cacheados.
"""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, Field, HttpUrl

from app.schemas.opportunity import Evidence, Recommendation


class BriefPlatform(StrEnum):
    # Dónde publica 30X, no de dónde recolectamos: la regla 2 trata de la recolección.
    LINKEDIN = "linkedin"
    INSTAGRAM = "instagram"
    YOUTUBE = "youtube"
    NEWSLETTER = "newsletter"


class BriefGoal(StrEnum):
    EDUCATE = "educate"
    SPARK_CONVERSATION = "spark_conversation"
    GENERATE_LEADS = "generate_leads"


class BriefFormat(StrEnum):
    POST = "post"
    CAROUSEL = "carousel"
    SHORT_VIDEO = "short_video"
    LONG_VIDEO = "long_video"
    ARTICLE = "article"


class BriefRequest(BaseModel):
    opportunity_id: str
    platform: BriefPlatform
    goal: BriefGoal
    format: BriefFormat


class BriefPoint(BaseModel):
    text: str
    evidence_urls: list[HttpUrl] = Field(min_length=1, description="Piezas que lo respaldan")


class EditorialBrief(BaseModel):
    id: int | None = Field(
        default=None,
        description="Id del brief guardado; None si la petición no vino de alguien del equipo",
    )
    version: int | None = Field(
        default=None, description="Versión dentro de su cadena; None si no se guardó"
    )
    opportunity_id: str
    topic: str
    platform: BriefPlatform
    goal: BriefGoal
    format: BriefFormat
    recommendation: Recommendation = Field(description="La de la oportunidad; el brief la respeta")
    recommendation_reason: str | None = None
    angle: str = Field(description="Ángulo propio de la marca para el tema")
    hook: str | None = Field(default=None, description="None si no superó la comprobación")
    structure: list[str] = Field(description="Pasos de la pieza, en orden")
    key_points: list[BriefPoint] = Field(min_length=1, description="Datos de la evidencia")
    why_it_fits: str | None = Field(
        default=None, description="Por qué encaja con la audiencia; None si no se comprobó"
    )
    # Los copia Python del perfil de marca, no el LLM. Con valor por defecto para que los briefs
    # guardados antes de existir se sigan leyendo.
    tone: list[str] = Field(default_factory=list, description="Tono del perfil; vacío sin perfil")
    call_to_action: str | None = Field(
        default=None, description="Cierre que busca la marca; None si no lo definió"
    )
    avoid: str | None = Field(
        default=None, description="Lo que la marca nunca dice; None si no lo definió"
    )
    profile_version: int | None = Field(
        default=None, description="Versión del perfil con la que se escribió; None sin perfil"
    )
    evidence: list[Evidence] = Field(description="Las piezas que cita el brief")
    limitations: list[str]
    model: str


class BriefCreate(BriefRequest):
    """Cuerpo de `POST /editorial/brief`. Solo para la ruta: la tool MCP usa `BriefRequest` y el
    asistente no ve `parent_brief_id`."""

    parent_brief_id: int | None = Field(
        default=None,
        description="Brief del usuario del que se regenera: la nueva versión va a su cadena",
    )
    week_pick_id: int | None = Field(
        default=None,
        description="Tema de Esta semana: el brief se escribe con la ejecución en que se congeló",
    )


class SavedBriefSummary(BaseModel):
    """Una fila por cadena de versiones, con los datos de la última."""

    id: int = Field(description="Id de la última versión")
    root_id: int
    version: int = Field(description="Número de la última versión")
    version_count: int
    opportunity_id: str
    topic: str = Field(description="El tema de la oportunidad cuando se generó el brief")
    platform: BriefPlatform
    goal: BriefGoal
    format: BriefFormat
    created_at: datetime = Field(description="Cuándo se guardó la última versión")


class BriefVersion(BaseModel):
    id: int
    version: int
    platform: BriefPlatform
    goal: BriefGoal
    format: BriefFormat
    created_at: datetime


class SavedBrief(BaseModel):
    id: int
    root_id: int
    version: int
    created_at: datetime
    request: BriefRequest
    brief: EditorialBrief
    versions: list[BriefVersion] = Field(description="Toda la cadena, por versión ascendente")


MAX_PIECE_ATTEMPT = 20


class PieceRequest(BaseModel):
    """Cuerpo de `POST /editorial/briefs/{id}/piece`. Solo opciones cerradas, como el brief."""

    attempt: int = Field(
        default=0,
        ge=0,
        le=MAX_PIECE_ATTEMPT,
        description="0 = la primera versión de la pieza; cada número da otra redacción cacheada",
    )


class PieceBlock(BaseModel):
    label: str = Field(
        description="Diapositiva, escena, sección o párrafo, con su tiempo si aplica"
    )
    text: str = Field(description="Lo que se lee o se dice")
    on_screen: str | None = Field(
        default=None, description="Texto en pantalla o en la imagen; None si el formato no lo usa"
    )


class BriefPiece(BaseModel):
    """La pieza lista para revisar y publicar, escrita a partir de un brief guardado."""

    brief_id: int
    attempt: int
    platform: BriefPlatform
    format: BriefFormat
    title: str | None = Field(
        description="Asunto, título del artículo o del vídeo; None en un post o un carrusel"
    )
    blocks: list[PieceBlock] = Field(min_length=1, description="La pieza, en orden")
    caption: str | None = Field(
        description="Texto que acompaña a un carrusel o un vídeo al publicarlo; None si no aplica"
    )
    hashtags: list[str] = Field(description="Sin «#»; vacío en newsletter y artículo")
    sources: list[HttpUrl] = Field(description="Piezas del brief en las que se apoya")
    notes: list[str] = Field(description="Lo que Python quitó o hay que revisar antes de publicar")
    model: str
