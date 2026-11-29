from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.workspace_access import WorkspaceAccess, workspace_access
from app.db.session import get_session
from app.schemas.week import WeekView
from app.services import week

router = APIRouter(tags=["week"])

NO_TOPICS = "Todavía no hay temas analizados"


def get_now() -> datetime:
    return datetime.now(UTC)


@router.get("/week", response_model=WeekView)
async def read_week(
    session: Annotated[AsyncSession, Depends(get_session)],
    access: Annotated[WorkspaceAccess, Depends(workspace_access)],
    now: Annotated[datetime, Depends(get_now)],
) -> WeekView:
    """Los temas de esta semana (se congelan con la primera lectura), los huecos de los días de
    publicación del perfil y lo que ya tiene día."""
    try:
        return await week.current_week(session, access.workspace, now=now, can_edit=access.can_edit)
    except week.NoServedRun:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, NO_TOPICS) from None
