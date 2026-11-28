"""Contrato de la semana y del calendario (`GET /week`, `/calendar`): lo consumen las vistas Esta
semana y Calendario. Cambiarlo rompe el trabajo de los demás: avisar en el canal antes."""

import datetime as dt
from enum import StrEnum

from pydantic import BaseModel, Field, model_validator

from app.schemas.editorial import BriefFormat, BriefPlatform
from app.schemas.opportunity import Evidence, Opportunity
from app.schemas.profile import Weekday


class EntryStatus(StrEnum):
    BRIEF_PENDING = "brief_pending"
    BRIEF_READY = "brief_ready"
    PUBLISHED = "published"


class CalendarEntry(BaseModel):
    id: int
    date: dt.date
    day: Weekday
    channel: BriefPlatform
    format: BriefFormat
    status: EntryStatus
    pick_id: int
    opportunity_id: str
    topic: str
    brief_id: int | None = Field(description="None mientras el brief no está listo")
    brief_error: str | None = Field(description="Por qué falló el último intento de brief")
    angle: str | None = Field(description="Del brief guardado; None sin brief")
    hook: str | None = Field(description="Del brief guardado; None sin brief o sin gancho")
    published_at: dt.datetime | None
    outside_profile: bool = Field(description="El perfil ya no publica ese día")


class WeekPick(BaseModel):
    id: int
    position: int = Field(description="Puesto en la semana, desde 1")
    opportunity: Opportunity = Field(description="Copia congelada al empezar la semana")
    evidence: list[Evidence]
    entry_id: int | None = Field(description="Entrada del calendario; None si no tiene día")


class WeekSlot(BaseModel):
    day: Weekday
    date: dt.date
    channel: BriefPlatform
    format: BriefFormat
    entry: CalendarEntry | None


class WeekView(BaseModel):
    week_start: dt.date
    week_end: dt.date
    target_count: int = Field(description="Días de publicación del perfil")
    picks: list[WeekPick] = Field(description="Los temas de la semana, en orden de ranking")
    slots: list[WeekSlot]
    extra_entries: list[CalendarEntry] = Field(
        description="Entradas en días que el perfil ya no tiene"
    )
    total_topics: int = Field(description="Todos los temas de la ejecución servida")
    can_edit: bool


class ScheduleRequest(BaseModel):
    day: Weekday
    pick_id: int | None = None
    opportunity_id: str | None = None

    @model_validator(mode="after")
    def _one_topic(self) -> "ScheduleRequest":
        if (self.pick_id is None) == (self.opportunity_id is None):
            raise ValueError("Indica pick_id u opportunity_id, uno de los dos")
        return self


class UpdateEntryRequest(BaseModel):
    published: bool


class CalendarTab(StrEnum):
    UPCOMING = "upcoming"
    PUBLISHED = "published"
    ALL = "all"


class CalendarRow(BaseModel):
    date: dt.date
    day: Weekday
    channel: BriefPlatform
    format: BriefFormat
    entry: CalendarEntry | None = Field(description="None: hueco del perfil sin tema")


class CalendarWeek(BaseModel):
    week_start: dt.date
    rows: list[CalendarRow]


class CalendarList(BaseModel):
    tab: CalendarTab
    weeks: list[CalendarWeek]
