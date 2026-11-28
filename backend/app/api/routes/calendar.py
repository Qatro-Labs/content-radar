from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.limits import RateLimiter
from app.api.routes.editorial import brief_admission, get_brief_limiter, get_briefer
from app.api.routes.week import get_now
from app.api.workspace_access import WorkspaceAccess, require_editor, workspace_access
from app.db.session import get_session
from app.editorial.briefs import Briefer
from app.schemas.week import (
    CalendarEntry,
    CalendarList,
    CalendarTab,
    ScheduleRequest,
    UpdateEntryRequest,
)
from app.services import calendar
from app.services.calendar import Team
from app.services.calendar_export import entries_to_ics, rows_to_csv

router = APIRouter(tags=["calendar"])

ERROR_STATUS = {
    calendar.NotFound: status.HTTP_404_NOT_FOUND,
    calendar.Conflict: status.HTTP_409_CONFLICT,
    calendar.Invalid: status.HTTP_422_UNPROCESSABLE_CONTENT,
}


def team_of(access: WorkspaceAccess) -> Team:
    # `require_editor` ya exigió sesión; el assert estrecha el tipo para pyright.
    assert access.user is not None
    return Team(workspace_id=access.workspace.id, user_id=access.user.user_id)


def http_error(e: calendar.CalendarError) -> HTTPException:
    return HTTPException(ERROR_STATUS[type(e)], str(e))


@router.get("/calendar", response_model=CalendarList)
async def read_calendar(
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(workspace_access)],
    now: Annotated[datetime, Depends(get_now)],
    tab: CalendarTab = CalendarTab.UPCOMING,
) -> CalendarList:
    """El calendario por semanas. Las filas sin `entry` son días del perfil sin tema (solo en la
    semana actual)."""
    return await calendar.list_calendar(session, access.workspace.id, tab, now=now)


def _download(body: str, media_type: str, filename: str) -> Response:
    return Response(
        body,
        media_type=f"{media_type}; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/calendar.csv", response_class=Response)
async def export_csv(
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(workspace_access)],
    now: Annotated[datetime, Depends(get_now)],
    tab: CalendarTab = CalendarTab.ALL,
) -> Response:
    listed = await calendar.list_calendar(session, access.workspace.id, tab, now=now)
    return _download(rows_to_csv(calendar.export_rows(listed)), "text/csv", "calendario.csv")


@router.get("/calendar.ics", response_class=Response)
async def export_ics(
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(workspace_access)],
    now: Annotated[datetime, Depends(get_now)],
    tab: CalendarTab = CalendarTab.ALL,
) -> Response:
    listed = await calendar.list_calendar(session, access.workspace.id, tab, now=now)
    ics = entries_to_ics(calendar.export_rows(listed), now)
    return _download(ics, "text/calendar", "calendario.ics")


@router.post("/calendar", response_model=CalendarEntry, status_code=status.HTTP_201_CREATED)
async def schedule_topic(
    body: ScheduleRequest,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(require_editor)],
    briefer: Annotated[Briefer | None, Depends(get_briefer)],
    limiter: Annotated[RateLimiter, Depends(get_brief_limiter)],
    now: Annotated[datetime, Depends(get_now)],
) -> CalendarEntry:
    """Pone un tema de la semana (`pick_id`) o de «Todos los temas» (`opportunity_id`) en un día de
    publicación del perfil y escribe su brief con el canal y el formato de ese día. Si el brief
    falla, el día queda elegido con `brief_error` y se reintenta con `/calendar/{id}/brief`."""
    async with brief_admission(request, limiter):
        try:
            return await calendar.schedule(session, team_of(access), body, briefer=briefer, now=now)
        except calendar.CalendarError as e:
            raise http_error(e) from None


@router.post("/calendar/{entry_id}/brief", response_model=CalendarEntry)
async def retry_brief(
    entry_id: int,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(require_editor)],
    briefer: Annotated[Briefer | None, Depends(get_briefer)],
    limiter: Annotated[RateLimiter, Depends(get_brief_limiter)],
    now: Annotated[datetime, Depends(get_now)],
) -> CalendarEntry:
    async with brief_admission(request, limiter):
        try:
            return await calendar.retry_brief(
                session, team_of(access), entry_id, briefer=briefer, now=now
            )
        except calendar.CalendarError as e:
            raise http_error(e) from None


@router.patch("/calendar/{entry_id}", response_model=CalendarEntry)
async def update_entry(
    entry_id: int,
    body: UpdateEntryRequest,
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(require_editor)],
    now: Annotated[datetime, Depends(get_now)],
) -> CalendarEntry:
    try:
        return await calendar.set_published(
            session, access.workspace.id, entry_id, published=body.published, now=now
        )
    except calendar.CalendarError as e:
        raise http_error(e) from None


@router.delete("/calendar/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(
    entry_id: int,
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(require_editor)],
) -> Response:
    """Quita el tema del día. Su brief sigue en «Briefs del equipo»."""
    try:
        await calendar.unschedule(session, access.workspace.id, entry_id)
    except calendar.CalendarError as e:
        raise http_error(e) from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)
