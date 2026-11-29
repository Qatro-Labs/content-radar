"""Los días elegidos de la semana y su brief (spec §6.2 y §7.2).

Elegir un día guarda la entrada antes de llamar al LLM: si el brief falla, el día sigue elegido con
su error y se puede reintentar. El brief se escribe con la ejecución de la que salió el tema, no con
la servida, porque la semana está congelada.
"""

import datetime as dt
from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.editorial.briefs import Briefer
from app.models import CalendarEntryRecord, EditorialBriefRecord, WeeklyPickRecord
from app.schemas.editorial import BriefFormat, BriefPlatform, BriefRequest
from app.schemas.profile import RadarProfile, Weekday
from app.schemas.week import (
    CalendarEntry,
    CalendarList,
    CalendarRow,
    CalendarTab,
    CalendarWeek,
    EntryStatus,
    ScheduleRequest,
)
from app.services import user_briefs
from app.services.calendar_export import ExportRow
from app.services.editorial import BriefError
from app.services.opportunities import get_served, served_run_id
from app.services.week import (
    WEEK_TIMEZONE,
    brief_is_stale,
    day_date,
    entries_between,
    load_profile,
    slots_for,
    to_entry,
    week_start,
)

DAY_TAKEN = "Ese día ya tiene un tema."
TOPIC_TAKEN = "Ese tema ya está en el calendario."
DAY_NOT_IN_PROFILE = "Tu marca no publica ese día."
ENTRY_NOT_FOUND = "No está en el calendario del equipo."
TOPIC_NOT_FOUND = "Ese tema no está en la semana ni en los temas actuales."
HAS_BRIEF = "Este día ya tiene su brief."
BRIEF_IN_PROGRESS = "El brief de este día se está preparando."
NO_PROFILE = "Tu marca no tiene días de publicación."


class CalendarError(Exception):
    """El mensaje se puede mostrar a la persona."""


class NotFound(CalendarError):
    pass


class Conflict(CalendarError):
    pass


class Invalid(CalendarError):
    pass


@dataclass(frozen=True)
class Team:
    workspace_id: int
    user_id: str


async def _profile(session: AsyncSession, workspace_id: int) -> RadarProfile:
    profile = await load_profile(session, workspace_id)
    if profile is None:
        raise Invalid(NO_PROFILE)
    return profile


async def _pick_for(
    session: AsyncSession, team: Team, request: ScheduleRequest, start: dt.date
) -> WeeklyPickRecord:
    this_week = (
        WeeklyPickRecord.workspace_id == team.workspace_id,
        WeeklyPickRecord.week_start == start,
    )
    if request.pick_id is not None:
        pick = await session.scalar(
            select(WeeklyPickRecord).where(*this_week, WeeklyPickRecord.id == request.pick_id)
        )
        if pick is None:
            raise NotFound(TOPIC_NOT_FOUND)
        return pick
    assert request.opportunity_id is not None  # lo garantiza ScheduleRequest
    pick = await session.scalar(
        select(WeeklyPickRecord).where(
            *this_week, WeeklyPickRecord.opportunity_id == request.opportunity_id
        )
    )
    if pick is not None:
        return pick
    return await _extra_pick(session, team, request.opportunity_id, start)


async def _extra_pick(
    session: AsyncSession, team: Team, opportunity_id: str, start: dt.date
) -> WeeklyPickRecord:
    """Un tema de «Todos los temas» que no está en la semana: se congela como extra."""
    served = await get_served(session, opportunity_id)
    run_id = await served_run_id(session)
    if served is None or run_id is None:
        raise NotFound(TOPIC_NOT_FOUND)
    last = await session.scalar(
        select(func.max(WeeklyPickRecord.position)).where(
            WeeklyPickRecord.workspace_id == team.workspace_id,
            WeeklyPickRecord.week_start == start,
        )
    )
    pick = WeeklyPickRecord(
        workspace_id=team.workspace_id,
        week_start=start,
        run_id=run_id,
        opportunity_id=opportunity_id,
        position=(last or 0) + 1,
        selected=False,
        payload=served.opportunity.model_dump(mode="json"),
        evidence=[e.model_dump(mode="json") for e in served.evidence],
    )
    session.add(pick)
    await session.flush()
    return pick


async def _taken_message(session: AsyncSession, team: Team, date: dt.date) -> str:
    busy = await session.scalar(
        select(CalendarEntryRecord.id).where(
            CalendarEntryRecord.workspace_id == team.workspace_id,
            CalendarEntryRecord.date == date,
        )
    )
    return DAY_TAKEN if busy is not None else TOPIC_TAKEN


async def schedule(
    session: AsyncSession,
    team: Team,
    request: ScheduleRequest,
    *,
    briefer: Briefer | None,
    now: dt.datetime,
) -> CalendarEntry:
    profile = await _profile(session, team.workspace_id)
    day = next((d for d in profile.publishing_days if d.day == request.day), None)
    if day is None:
        raise Invalid(DAY_NOT_IN_PROFILE)
    start = week_start(now)
    date = day_date(start, request.day)
    pick = await _pick_for(session, team, request, start)
    entry = CalendarEntryRecord(
        workspace_id=team.workspace_id,
        weekly_pick_id=pick.id,
        date=date,
        day=request.day.value,
        channel=day.channel.value,
        format=day.format.value,
        status=EntryStatus.BRIEF_PENDING.value,
        created_by=team.user_id,
    )
    session.add(entry)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise Conflict(await _taken_message(session, team, date)) from None
    await _write_brief(session, team, entry, pick, profile, briefer=briefer, now=now)
    return await load_entry(session, team.workspace_id, entry.id)


async def _write_brief(
    session: AsyncSession,
    team: Team,
    entry: CalendarEntryRecord,
    pick: WeeklyPickRecord,
    profile: RadarProfile,
    *,
    briefer: Briefer | None,
    now: dt.datetime,
) -> None:
    request = BriefRequest(
        opportunity_id=pick.opportunity_id,
        platform=BriefPlatform(entry.channel),
        goal=profile.goal,
        format=BriefFormat(entry.format),
    )
    entry_id, pick_run = entry.id, pick.run_id
    try:
        brief = await user_briefs.create_brief(
            session,
            request,
            workspace_id=team.workspace_id,
            created_by=team.user_id,
            parent_brief_id=None,
            briefer=briefer,
            now=now,
            run_id=pick_run,
        )
        update = {"brief_id": brief.id, "brief_error": None, "status": EntryStatus.BRIEF_READY}
    except BriefError as e:
        update = {"brief_error": str(e)}
    # Se relee: `create_brief` confirma su propia transacción.
    fresh = await session.get(CalendarEntryRecord, entry_id, populate_existing=True)
    assert fresh is not None
    for field, value in update.items():
        setattr(fresh, field, value)
    await session.commit()


async def _entry_record(
    session: AsyncSession, workspace_id: int, entry_id: int
) -> CalendarEntryRecord:
    entry = await session.scalar(
        select(CalendarEntryRecord).where(
            CalendarEntryRecord.id == entry_id, CalendarEntryRecord.workspace_id == workspace_id
        )
    )
    if entry is None:
        raise NotFound(ENTRY_NOT_FOUND)
    return entry


async def load_entry(session: AsyncSession, workspace_id: int, entry_id: int) -> CalendarEntry:
    row = (
        await session.execute(
            select(CalendarEntryRecord, WeeklyPickRecord, EditorialBriefRecord, brief_is_stale())
            .join(WeeklyPickRecord, WeeklyPickRecord.id == CalendarEntryRecord.weekly_pick_id)
            .outerjoin(
                EditorialBriefRecord, EditorialBriefRecord.id == CalendarEntryRecord.brief_id
            )
            .where(
                CalendarEntryRecord.id == entry_id,
                CalendarEntryRecord.workspace_id == workspace_id,
            )
            .execution_options(populate_existing=True)
        )
    ).first()
    if row is None:
        raise NotFound(ENTRY_NOT_FOUND)
    profile = await load_profile(session, workspace_id)
    days: set[Weekday] = {d.day for d in profile.publishing_days} if profile else set()
    return to_entry(row[0], row[1], row[2], days, stale=row[3])


async def retry_brief(
    session: AsyncSession,
    team: Team,
    entry_id: int,
    *,
    briefer: Briefer | None,
    now: dt.datetime,
) -> CalendarEntry:
    entry = await _entry_record(session, team.workspace_id, entry_id)
    if entry.brief_id is not None:
        raise Conflict(HAS_BRIEF)
    # Sin error y reciente: otra petición está escribiendo el brief; repetirlo pagaría dos veces.
    stale = await session.scalar(select(brief_is_stale()).where(CalendarEntryRecord.id == entry.id))
    if entry.brief_error is None and not stale:
        raise Conflict(BRIEF_IN_PROGRESS)
    pick = await session.get(WeeklyPickRecord, entry.weekly_pick_id)
    assert pick is not None  # FK
    profile = await _profile(session, team.workspace_id)
    await _write_brief(session, team, entry, pick, profile, briefer=briefer, now=now)
    return await load_entry(session, team.workspace_id, entry_id)


async def set_published(
    session: AsyncSession, workspace_id: int, entry_id: int, *, published: bool, now: dt.datetime
) -> CalendarEntry:
    entry = await _entry_record(session, workspace_id, entry_id)
    if published:
        entry.status, entry.published_at = EntryStatus.PUBLISHED, now
    else:
        ready = entry.brief_id is not None
        entry.status = EntryStatus.BRIEF_READY if ready else EntryStatus.BRIEF_PENDING
        entry.published_at = None
    await session.commit()
    return await load_entry(session, workspace_id, entry_id)


async def unschedule(session: AsyncSession, workspace_id: int, entry_id: int) -> None:
    entry = await _entry_record(session, workspace_id, entry_id)
    await session.delete(entry)
    await session.commit()


STATUS_LABEL = {
    EntryStatus.BRIEF_PENDING: "Preparando brief",
    EntryStatus.BRIEF_READY: "Brief listo",
    EntryStatus.PUBLISHED: "Publicada",
}


def _in_tab(entry: CalendarEntry, tab: CalendarTab, today: dt.date) -> bool:
    if tab is CalendarTab.PUBLISHED:
        return entry.status is EntryStatus.PUBLISHED
    if tab is CalendarTab.UPCOMING:
        return entry.date >= today and entry.status is not EntryStatus.PUBLISHED
    return True


def _empty_slots(
    profile: RadarProfile | None,
    taken: set[dt.date],
    tab: CalendarTab,
    *,
    now: dt.datetime,
    today: dt.date,
) -> list[CalendarRow]:
    """Los huecos «Sin tema» solo existen en la semana actual: es la única congelada."""
    if tab is CalendarTab.PUBLISHED or profile is None:
        return []
    return [
        CalendarRow(date=s.date, day=s.day, channel=s.channel, format=s.format, entry=None)
        for s in slots_for(week_start(now), profile.publishing_days, [])
        if s.date not in taken and (tab is CalendarTab.ALL or s.date >= today)
    ]


async def list_calendar(
    session: AsyncSession, workspace_id: int, tab: CalendarTab, *, now: dt.datetime
) -> CalendarList:
    profile = await load_profile(session, workspace_id)
    profile_days = {d.day for d in profile.publishing_days} if profile else set()
    today = now.astimezone(WEEK_TIMEZONE).date()
    entries = await entries_between(
        session, workspace_id, first=None, last=None, profile_days=profile_days
    )
    rows = [
        CalendarRow(date=e.date, day=e.day, channel=e.channel, format=e.format, entry=e)
        for e in entries
        if _in_tab(e, tab, today)
    ]
    rows += _empty_slots(profile, {e.date for e in entries}, tab, now=now, today=today)
    # Lo próximo, de hoy en adelante; lo publicado y el histórico, lo más reciente primero.
    rows.sort(key=lambda r: r.date, reverse=tab is not CalendarTab.UPCOMING)
    weeks: dict[dt.date, list[CalendarRow]] = {}
    for r in rows:
        weeks.setdefault(r.date - dt.timedelta(days=r.date.weekday()), []).append(r)
    return CalendarList(
        tab=tab, weeks=[CalendarWeek(week_start=s, rows=rs) for s, rs in weeks.items()]
    )


def export_rows(listed: CalendarList) -> list[ExportRow]:
    return [
        ExportRow(
            entry_id=r.entry.id,
            date=r.date,
            day=r.day,
            topic=r.entry.topic,
            format=r.format,
            channel=r.channel,
            status=STATUS_LABEL[r.entry.status],
            angle=r.entry.angle,
            hook=r.entry.hook,
        )
        for w in listed.weeks
        for r in w.rows
        if r.entry is not None
    ]
