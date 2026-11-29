"""La semana del equipo: qué temas entran, cuándo se congelan y en qué días se publican.

Spec `2026-11-27-herramienta-de-contenido-design.md` §6.2, §7.2 y §7.6; la congelación, del diseño
configurable §6.8.6.
"""

import datetime as dt
from collections.abc import Sequence
from zoneinfo import ZoneInfo

from sqlalchemy import ColumnElement, func, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import CalendarEntryRecord, EditorialBriefRecord, WeeklyPickRecord
from app.models.workspaces import WorkspaceRecord
from app.schemas.editorial import BriefFormat, BriefPlatform, EditorialBrief
from app.schemas.opportunity import Evidence, Opportunity, Recommendation
from app.schemas.profile import PublishingDay, RadarProfile, Weekday
from app.schemas.week import CalendarEntry, EntryStatus, WeekPick, WeekSlot, WeekView
from app.services.opportunities import (
    ServedOpportunity,
    ServedRun,
    list_served,
    served_run_id,
)
from app.services.workspaces import current_profile

# Un solo workspace (30X, en Colombia): basta una zona fija. El diseño configurable la saca de la
# región de cada workspace.
WEEK_TIMEZONE = ZoneInfo("America/Bogota")
DAYS_PER_WEEK = 7
# §7.6: «Esperar un caso real» y «Descartar» no se proponen para publicar esta semana.
WEEKLY_RECOMMENDATIONS = {Recommendation.PUBLISH_NOW, Recommendation.FIND_ANGLE}
WEEKDAY_ORDER = list(Weekday)
FREEZE_LOCK = text("select pg_advisory_xact_lock(hashtext(:key))")
# Un brief tarda 10–20 s. Una entrada sin brief ni error más allá de esto se quedó a medias (el
# proceso se cayó durante la llamada al LLM): se muestra como error y se puede reintentar.
BRIEF_STALE_AFTER = dt.timedelta(minutes=2)
BRIEF_INTERRUPTED = "El brief se interrumpió; inténtalo de nuevo"


def brief_is_stale() -> ColumnElement[bool]:
    # Reloj de la DB, el mismo que escribió `created_at`.
    return CalendarEntryRecord.created_at < func.now() - BRIEF_STALE_AFTER


class NoServedRun(Exception):
    pass


def week_start(now: dt.datetime) -> dt.date:
    local = now.astimezone(WEEK_TIMEZONE).date()
    return local - dt.timedelta(days=local.weekday())


def day_date(start: dt.date, day: Weekday) -> dt.date:
    return start + dt.timedelta(days=WEEKDAY_ORDER.index(day))


def pick_topics(items: Sequence[ServedOpportunity], count: int) -> list[ServedOpportunity]:
    """Los primeros `count` temas publicables con audience fit, en orden de ranking. Nunca rellena
    con otros si no llegan (regla 3)."""
    eligible = [
        s
        for s in items
        if s.opportunity.recommendation in WEEKLY_RECOMMENDATIONS
        and s.opportunity.audience_fit_score is not None
    ]
    return eligible[:count]


async def load_profile(session: AsyncSession, workspace_id: int) -> RadarProfile | None:
    record = await current_profile(session, workspace_id)
    return None if record is None else RadarProfile.model_validate(record.profile)


async def _freeze(
    session: AsyncSession, workspace_id: int, start: dt.date, run: ServedRun, count: int
) -> None:
    await session.execute(FREEZE_LOCK, {"key": f"weekly_picks:{workspace_id}:{start}"})
    frozen = await session.scalar(
        select(WeeklyPickRecord.id).where(
            WeeklyPickRecord.workspace_id == workspace_id,
            WeeklyPickRecord.week_start == start,
            WeeklyPickRecord.selected,
        )
    )
    if frozen is not None:
        return
    run_id = await served_run_id(session)
    if run_id is None:
        raise NoServedRun
    picked = pick_topics(run.items, count)
    if picked:
        rows = [
            {
                "workspace_id": workspace_id,
                "week_start": start,
                "run_id": run_id,
                "opportunity_id": s.opportunity.id,
                "position": position,
                "selected": True,
                "payload": s.opportunity.model_dump(mode="json"),
                "evidence": [e.model_dump(mode="json") for e in s.evidence],
            }
            for position, s in enumerate(picked, start=1)
        ]
        # Un tema que el equipo ya añadió desde el expediente se queda como extra.
        await session.execute(insert(WeeklyPickRecord).values(rows).on_conflict_do_nothing())
    await session.commit()


def to_entry(
    entry: CalendarEntryRecord,
    pick: WeeklyPickRecord,
    brief: EditorialBriefRecord | None,
    profile_days: set[Weekday],
    *,
    stale: bool,
) -> CalendarEntry:
    interrupted = stale and entry.brief_id is None and entry.brief_error is None
    saved = EditorialBrief.model_validate(brief.brief | {"id": brief.id}) if brief else None
    return CalendarEntry(
        id=entry.id,
        date=entry.date,
        day=Weekday(entry.day),
        channel=BriefPlatform(entry.channel),
        format=BriefFormat(entry.format),
        status=EntryStatus(entry.status),
        pick_id=pick.id,
        opportunity_id=pick.opportunity_id,
        topic=Opportunity.model_validate(pick.payload).topic,
        brief_id=entry.brief_id,
        brief_error=BRIEF_INTERRUPTED if interrupted else entry.brief_error,
        angle=saved.angle if saved else None,
        hook=saved.hook if saved else None,
        published_at=entry.published_at,
        outside_profile=Weekday(entry.day) not in profile_days,
    )


async def entries_between(
    session: AsyncSession,
    workspace_id: int,
    *,
    first: dt.date | None,
    last: dt.date | None,
    profile_days: set[Weekday],
) -> list[CalendarEntry]:
    query = (
        select(CalendarEntryRecord, WeeklyPickRecord, EditorialBriefRecord, brief_is_stale())
        .join(WeeklyPickRecord, WeeklyPickRecord.id == CalendarEntryRecord.weekly_pick_id)
        .outerjoin(EditorialBriefRecord, EditorialBriefRecord.id == CalendarEntryRecord.brief_id)
        .where(CalendarEntryRecord.workspace_id == workspace_id)
        .order_by(CalendarEntryRecord.date)
    )
    if first is not None:
        query = query.where(CalendarEntryRecord.date >= first)
    if last is not None:
        query = query.where(CalendarEntryRecord.date <= last)
    rows = await session.execute(query)
    return [to_entry(e, p, b, profile_days, stale=stale) for e, p, b, stale in rows]


def slots_for(
    start: dt.date, days: Sequence[PublishingDay], entries: Sequence[CalendarEntry]
) -> list[WeekSlot]:
    by_date = {e.date: e for e in entries}
    ordered = sorted(days, key=lambda d: WEEKDAY_ORDER.index(d.day))
    return [
        WeekSlot(
            day=d.day,
            date=day_date(start, d.day),
            channel=d.channel,
            format=d.format,
            entry=by_date.get(day_date(start, d.day)),
        )
        for d in ordered
    ]


async def current_week(
    session: AsyncSession, workspace: WorkspaceRecord, *, now: dt.datetime, can_edit: bool
) -> WeekView:
    """`NoServedRun` si todavía no hay ninguna ejecución de `analyze` que servir."""
    start = week_start(now)
    end = start + dt.timedelta(days=DAYS_PER_WEEK - 1)
    run = await list_served(session)
    if run is None:
        raise NoServedRun
    profile = await load_profile(session, workspace.id)
    days = profile.publishing_days if profile else []
    await _freeze(session, workspace.id, start, run, len(days))
    picks = list(
        await session.scalars(
            select(WeeklyPickRecord)
            .where(
                WeeklyPickRecord.workspace_id == workspace.id,
                WeeklyPickRecord.week_start == start,
                WeeklyPickRecord.selected,
            )
            .order_by(WeeklyPickRecord.position)
        )
    )
    profile_days = {d.day for d in days}
    entries = await entries_between(
        session, workspace.id, first=start, last=end, profile_days=profile_days
    )
    entry_by_pick = {e.pick_id: e.id for e in entries}
    return WeekView(
        week_start=start,
        week_end=end,
        target_count=len(days),
        picks=[
            WeekPick(
                id=p.id,
                position=p.position,
                opportunity=Opportunity.model_validate(p.payload),
                evidence=[Evidence.model_validate(e) for e in p.evidence],
                entry_id=entry_by_pick.get(p.id),
            )
            for p in picks
        ],
        slots=slots_for(start, days, entries),
        extra_entries=[e for e in entries if e.outside_profile],
        total_topics=len(run.items),
        can_edit=can_edit,
    )


async def pick_run_id(
    session: AsyncSession, workspace_id: int, pick_id: int, opportunity_id: str
) -> int | None:
    """Ejecución del tema congelado; None si el pick no es de este workspace o de este tema."""
    return await session.scalar(
        select(WeeklyPickRecord.run_id).where(
            WeeklyPickRecord.id == pick_id,
            WeeklyPickRecord.workspace_id == workspace_id,
            WeeklyPickRecord.opportunity_id == opportunity_id,
        )
    )
