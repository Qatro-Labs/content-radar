"""Elegir día, reintentar el brief, marcar como publicada y quitar (`/calendar`)."""

from datetime import datetime, timedelta

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select

from app.agent.limits import RateLimiter
from app.api.auth import SupabaseJwks, get_signing_keys
from app.api.routes.editorial import get_brief_limiter, get_briefer
from app.api.routes.week import get_now
from app.core.config import Settings, get_settings
from app.db.session import get_session
from app.main import app
from app.models import (
    CalendarEntryRecord,
    EditorialBriefRecord,
    OpportunityRecord,
    WeeklyPickRecord,
)
from tests.test_auth import SUPABASE_URL, FakeFetcher, bearer, token
from tests.test_editorial_brief import FakeBriefer, seed
from tests.test_opportunity_routes import add_run, fixture_results
from tests.test_user_briefs import OTHER_MEMBER_ID, STRANGER
from tests.test_week import NOW, WEEK
from tests.test_week import workspace as workspace  # noqa: F401 — fixture compartida

CALENDAR = "/api/v1/calendar"
MEMBER = bearer(token())


class Briefers:
    """El briefer que usan las rutas, cambiable a mitad de test."""

    def __init__(self) -> None:
        self.current = FakeBriefer()


@pytest.fixture
def briefers() -> Briefers:
    return Briefers()


@pytest.fixture
async def client(session, briefers):
    async def override():
        yield session

    settings = Settings(supabase_url=SUPABASE_URL)
    keys = SupabaseJwks(FakeFetcher())
    limiter = RateLimiter(per_ip_per_hour=50, global_per_day=300)
    app.dependency_overrides[get_session] = override
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_signing_keys] = lambda: keys
    app.dependency_overrides[get_now] = lambda: NOW
    app.dependency_overrides[get_brief_limiter] = lambda: limiter
    app.dependency_overrides[get_briefer] = lambda: briefers.current
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            yield c
    finally:
        app.dependency_overrides.clear()


async def week_with_brief_topic(session, client) -> dict:
    """Una semana cuyo primer tema tiene piezas comprobadas, así que su brief se puede escribir;
    detrás, los temas del fixture (sin piezas) en la misma ejecución."""
    opportunity_id = await seed(session)
    record = await session.scalar(
        select(OpportunityRecord).where(OpportunityRecord.opportunity_id == opportunity_id)
    )
    assert record is not None
    # `seed` deja el tema en «Esperar un caso real», que no entra en la semana.
    record.payload = record.payload | {"recommendation": "publish_now"}
    for rank, r in enumerate(fixture_results(), start=record.rank + 1):
        session.add(
            OpportunityRecord(
                run_id=record.run_id,
                opportunity_id=r.opportunity.id,
                rank=rank,
                payload=r.opportunity.model_dump(mode="json"),
                evidence=[e.model_dump(mode="json") for e in r.evidence],
                timeline=r.timeline.model_dump(mode="json"),
            )
        )
    await session.commit()
    week = (await client.get(WEEK)).json()
    assert week["picks"][0]["opportunity"]["id"] == opportunity_id
    return week


async def count(session, model) -> int:
    return await session.scalar(select(func.count()).select_from(model)) or 0


async def test_member_schedules_a_pick_and_gets_its_brief(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]

    response = await client.post(
        CALENDAR, json={"pick_id": pick["id"], "day": "wed"}, headers=MEMBER
    )

    assert response.status_code == 201
    entry = response.json()
    assert (entry["date"], entry["status"], entry["format"]) == (
        "2026-12-02",
        "brief_ready",
        "carousel",
    )
    assert entry["angle"] and entry["brief_error"] is None
    brief = await session.get(EditorialBriefRecord, entry["brief_id"])
    assert brief is not None and brief.workspace_id == workspace.id
    assert (brief.request["platform"], brief.request["format"]) == ("instagram", "carousel")
    week = (await client.get(WEEK)).json()
    assert week["slots"][1]["entry"]["id"] == entry["id"]
    assert week["picks"][0]["entry_id"] == entry["id"]


async def test_brief_uses_the_run_of_the_pick(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    # Una ejecución más nueva, servida desde ahora, sin el tema congelado.
    await add_run(session, fixture_results()[3:], finished_at=datetime(2026, 12, 1))

    response = await client.post(
        CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER
    )

    assert response.json()["status"] == "brief_ready"


async def test_busy_day_is_409_and_keeps_one_entry(session, client, workspace):
    picks = (await week_with_brief_topic(session, client))["picks"]
    await client.post(CALENDAR, json={"pick_id": picks[0]["id"], "day": "mon"}, headers=MEMBER)

    response = await client.post(
        CALENDAR, json={"pick_id": picks[1]["id"], "day": "mon"}, headers=MEMBER
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Ese día ya tiene un tema."
    assert await count(session, CalendarEntryRecord) == 1


async def test_scheduled_topic_cannot_take_a_second_day(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)

    response = await client.post(
        CALENDAR, json={"pick_id": pick["id"], "day": "fri"}, headers=MEMBER
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Ese tema ya está en el calendario."


async def test_day_outside_the_profile_is_422(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]

    response = await client.post(
        CALENDAR, json={"pick_id": pick["id"], "day": "sun"}, headers=MEMBER
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "Tu marca no publica ese día."


async def test_unknown_pick_is_404(session, client, workspace):
    await week_with_brief_topic(session, client)

    response = await client.post(CALENDAR, json={"pick_id": 999999, "day": "mon"}, headers=MEMBER)

    assert response.status_code == 404


async def test_llm_failure_keeps_the_entry_pending_with_its_error(
    session, client, workspace, briefers
):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    briefers.current = FakeBriefer(fail=True)

    failed = await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)

    assert failed.status_code == 201
    assert failed.json()["status"] == "brief_pending" and failed.json()["brief_id"] is None
    assert failed.json()["brief_error"] == "No se pudo generar el brief; inténtalo de nuevo"

    briefers.current = FakeBriefer()
    retried = await client.post(f"{CALENDAR}/{failed.json()['id']}/brief", headers=MEMBER)

    assert retried.status_code == 200
    assert retried.json()["status"] == "brief_ready" and retried.json()["brief_error"] is None


async def test_retry_with_a_brief_already_is_409(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = (
        await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)
    ).json()

    response = await client.post(f"{CALENDAR}/{entry['id']}/brief", headers=MEMBER)

    assert response.status_code == 409


async def test_opportunity_from_the_dossier_becomes_an_extra_pick(session, client, workspace):
    week = await week_with_brief_topic(session, client)
    in_week = {p["opportunity"]["id"] for p in week["picks"]}
    outside = next(o.opportunity.id for o in fixture_results() if o.opportunity.id not in in_week)

    response = await client.post(
        CALENDAR, json={"opportunity_id": outside, "day": "fri"}, headers=MEMBER
    )

    assert response.status_code == 201 and response.json()["opportunity_id"] == outside
    extra = await session.scalar(
        select(WeeklyPickRecord).where(WeeklyPickRecord.opportunity_id == outside)
    )
    assert extra is not None and extra.selected is False
    after = (await client.get(WEEK)).json()
    assert outside not in {p["opportunity"]["id"] for p in after["picks"]}
    assert after["slots"][2]["entry"]["opportunity_id"] == outside


async def test_pick_id_and_opportunity_id_together_is_422(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]

    response = await client.post(
        CALENDAR,
        json={"pick_id": pick["id"], "opportunity_id": "opp_001", "day": "mon"},
        headers=MEMBER,
    )

    assert response.status_code == 422


async def test_mark_published_and_back(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = (
        await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)
    ).json()

    published = await client.patch(
        f"{CALENDAR}/{entry['id']}", json={"published": True}, headers=MEMBER
    )
    back = await client.patch(
        f"{CALENDAR}/{entry['id']}", json={"published": False}, headers=MEMBER
    )

    assert published.json()["status"] == "published" and published.json()["published_at"]
    assert back.json()["status"] == "brief_ready" and back.json()["published_at"] is None


async def test_delete_frees_the_day_and_keeps_the_brief(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = (
        await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)
    ).json()

    response = await client.delete(f"{CALENDAR}/{entry['id']}", headers=MEMBER)

    assert response.status_code == 204
    assert await count(session, CalendarEntryRecord) == 0
    assert await session.get(EditorialBriefRecord, entry["brief_id"]) is not None
    again = await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)
    assert again.status_code == 201


async def test_other_member_can_edit_the_team_calendar(session, client, workspace):
    from app.services.workspaces import add_member

    await add_member(session, workspace.id, OTHER_MEMBER_ID, "member")
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = (
        await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)
    ).json()

    response = await client.patch(
        f"{CALENDAR}/{entry['id']}",
        json={"published": True},
        headers=bearer(token(sub=OTHER_MEMBER_ID)),
    )

    assert response.status_code == 200


@pytest.mark.parametrize(
    ("headers", "expected"), [(None, 401), (STRANGER, 403)], ids=["anonymous-401", "stranger-403"]
)
async def test_writes_need_a_member(session, client, workspace, headers, expected):
    pick = (await week_with_brief_topic(session, client))["picks"][0]

    response = await client.post(
        CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=headers
    )

    assert response.status_code == expected
    assert await count(session, CalendarEntryRecord) == 0


async def _pending_without_error(session, client, *, minutes_ago: int) -> int:
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = (
        await client.post(CALENDAR, json={"pick_id": pick["id"], "day": "mon"}, headers=MEMBER)
    ).json()
    record = await session.get(CalendarEntryRecord, entry["id"])
    assert record is not None
    record.brief_id, record.brief_error, record.status = None, None, "brief_pending"
    record.created_at = func.now() - timedelta(minutes=minutes_ago)
    await session.commit()
    return entry["id"]


async def test_a_brief_still_being_written_cannot_be_retried(session, client, workspace):
    entry_id = await _pending_without_error(session, client, minutes_ago=0)

    shown = (await client.get(WEEK)).json()["slots"][0]["entry"]
    response = await client.post(f"{CALENDAR}/{entry_id}/brief", headers=MEMBER)

    assert shown["status"] == "brief_pending" and shown["brief_error"] is None
    assert response.status_code == 409


async def test_a_brief_stuck_for_minutes_shows_as_interrupted_and_can_be_retried(
    session, client, workspace
):
    entry_id = await _pending_without_error(session, client, minutes_ago=5)

    shown = (await client.get(WEEK)).json()["slots"][0]["entry"]
    response = await client.post(f"{CALENDAR}/{entry_id}/brief", headers=MEMBER)

    assert shown["brief_error"] == "El brief se interrumpió; inténtalo de nuevo"
    assert response.status_code == 200 and response.json()["status"] == "brief_ready"


BRIEF = "/api/v1/editorial/brief"


def week_brief_body(pick: dict, **extra) -> dict:
    return {
        "opportunity_id": pick["opportunity"]["id"],
        "platform": "linkedin",
        "goal": "educate",
        "format": "post",
        "week_pick_id": pick["id"],
        **extra,
    }


async def test_week_brief_uses_the_run_of_the_pick(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    await add_run(session, fixture_results()[3:], finished_at=datetime(2026, 12, 1))

    response = await client.post(BRIEF, json=week_brief_body(pick), headers=MEMBER)

    assert response.status_code == 200
    assert response.json()["opportunity_id"] == pick["opportunity"]["id"]


async def test_week_brief_without_the_pick_id_uses_the_served_run(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    await add_run(session, fixture_results()[3:], finished_at=datetime(2026, 12, 1))
    body = week_brief_body(pick)
    del body["week_pick_id"]

    response = await client.post(BRIEF, json=body, headers=MEMBER)

    assert response.status_code == 404


async def test_week_brief_with_a_pick_of_another_topic_is_404(session, client, workspace):
    picks = (await week_with_brief_topic(session, client))["picks"]

    body = week_brief_body(picks[0], week_pick_id=picks[1]["id"])
    response = await client.post(BRIEF, json=body, headers=MEMBER)

    assert response.status_code == 404
