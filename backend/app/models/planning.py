"""La semana congelada (`weekly_picks`) y los días elegidos (`calendar_entries`)."""

import datetime as dt
from typing import Any

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class WeeklyPickRecord(TimestampMixin, Base):
    """Copia de un tema tal como estaba al congelar la semana: los clusters cambian entre
    ejecuciones y el calendario no puede depender de un `opportunity_id` que ya no se sirve."""

    __tablename__ = "weekly_picks"
    __table_args__ = (
        UniqueConstraint(
            "workspace_id",
            "week_start",
            "opportunity_id",
            name="uq_weekly_picks_workspace_id_week_start_opportunity_id",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    workspace_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workspaces.id", ondelete="CASCADE")
    )
    week_start: Mapped[dt.date] = mapped_column(Date)
    # Sin FK, como en los briefs: borrar una ejecución no debe borrar la semana del equipo.
    run_id: Mapped[int] = mapped_column(Integer)
    opportunity_id: Mapped[str] = mapped_column(String(64))
    position: Mapped[int] = mapped_column(Integer)
    # False: lo añadió el equipo desde el expediente; no cuenta como tema de la semana.
    selected: Mapped[bool] = mapped_column(Boolean)
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB)  # Opportunity
    evidence: Mapped[list[dict[str, Any]]] = mapped_column(JSONB)  # list[Evidence]


class CalendarEntryRecord(TimestampMixin, Base):
    __tablename__ = "calendar_entries"
    __table_args__ = (
        UniqueConstraint("workspace_id", "date", name="uq_calendar_entries_workspace_id_date"),
        UniqueConstraint("weekly_pick_id", name="uq_calendar_entries_weekly_pick_id"),
        CheckConstraint("status in ('brief_pending', 'brief_ready', 'published')", name="status"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    workspace_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("workspaces.id", ondelete="CASCADE")
    )
    weekly_pick_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("weekly_picks.id", ondelete="CASCADE")
    )
    date: Mapped[dt.date] = mapped_column(Date)
    day: Mapped[str] = mapped_column(String(3))
    channel: Mapped[str] = mapped_column(String(32))
    format: Mapped[str] = mapped_column(String(32))
    status: Mapped[str] = mapped_column(String(16))
    brief_id: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("editorial_briefs.id", ondelete="SET NULL")
    )
    brief_error: Mapped[str | None] = mapped_column(Text)
    published_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    created_by: Mapped[str] = mapped_column(Text)
