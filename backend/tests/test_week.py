"""La semana congelada (`weekly_picks`) y `GET /week`."""

from datetime import UTC, date, datetime

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select

from app.api.auth import SupabaseJwks, get_signing_keys
from app.api.routes.week import get_now
from app.core.config import Settings, get_settings
from app.db.session import get_session
from app.jobs.seed_workspace import THIRTY_X_PROFILE, seed_thirty_x
from app.main import app
from app.models import WeeklyPickRecord
from app.schemas.editorial import BriefFormat, BriefPlatform
from app.schemas.opportunity import Recommendation
from app.schemas.profile import PublishingDay, Weekday
from app.services.opportunities import ServedOpportunity
from app.services.week import pick_topics, week_start
from app.services.workspaces import add_member, save_profile
from tests.test_auth import SUPABASE_URL, USER_ID, FakeFetcher, bearer, token
from tests.test_opportunity_routes import add_run, fixture_results

# Miércoles 2 dic 2026, 15:00 en Bogotá: la semana empieza el lunes 30 nov.
NOW = datetime(2026, 12, 2, 20, tzinfo=UTC)
WEEK = "/api/v1/week"
MEMBER = bearer(token())


def served(recommendation: str, fit: float | None) -> ServedOpportunity:
    result = fixture_results()[0]
    o = result.opportunity.model_copy(
        update={"recommendation": Recommendation(recommendation), "audience_fit_score": fit}
    )
    return ServedOpportunity(opportunity=o, evidence=result.evidence, timeline=result.timeline)


def test_week_start_is_monday_in_bogota():
    # Domingo 29 nov a las 22:00 en Bogotá ya es lunes en UTC: sigue siendo la semana del 23.
    assert week_start(datetime(2026, 11, 30, 3, tzinfo=UTC)) == date(2026, 11, 23)
    assert week_start(NOW) == date(2026, 11, 30)


@pytest.mark.parametrize(
    ("recommendation", "fit", "kept"),
    [
        ("publish_now", 80.0, True),
        ("find_angle", 50.0, True),
        ("wait_for_case", 80.0, False),
        ("discard", 80.0, False),
        ("publish_now", None, False),
    ],
    ids=["publish_now", "find_angle", "wait", "discard", "no_fit"],
)
def test_pick_topics_keeps_only_publishable_topics_with_fit(recommendation, fit, kept):
    assert len(pick_topics([served(recommendation, fit)], 3)) == (1 if kept else 0)


def test_pick_topics_never_fills_up_to_count():
    items = [served("publish_now", 80.0), served("discard", 80.0), served("find_angle", 60.0)]

    picked = pick_topics(items, 3)

    assert [p.opportunity.recommendation for p in picked] == ["publish_now", "find_angle"]


def test_pick_topics_stops_at_count_in_ranking_order():
    items = [served("publish_now", 80.0), served("find_angle", 60.0), served("publish_now", 70.0)]

    assert [p.opportunity.audience_fit_score for p in pick_topics(items, 2)] == [80.0, 60.0]


@pytest.fixture
async def client(session):
    async def override():
        yield session

    settings = Settings(supabase_url=SUPABASE_URL)
    keys = SupabaseJwks(FakeFetcher())
    app.dependency_overrides[get_session] = override
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_signing_keys] = lambda: keys
    app.dependency_overrides[get_now] = lambda: NOW
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            yield c
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
async def workspace(session):
    workspace = await seed_thirty_x(session)
    await add_member(session, workspace.id, USER_ID, "owner")
    return workspace


async def pick_count(session) -> int:
    return await session.scalar(select(func.count()).select_from(WeeklyPickRecord)) or 0


async def test_get_week_freezes_picks_once(session, client, workspace):
    await add_run(session, fixture_results())

    first = (await client.get(WEEK)).json()
    again = (await client.get(WEEK)).json()

    assert [p["opportunity"]["id"] for p in first["picks"]] == ["opp_001", "opp_002", "opp_003"]
    assert [p["id"] for p in again["picks"]] == [p["id"] for p in first["picks"]]
    assert [p["position"] for p in first["picks"]] == [1, 2, 3]
    assert await pick_count(session) == 3
    assert first["week_start"] == "2026-11-30" and first["week_end"] == "2026-12-06"
    assert first["target_count"] == 3
    assert first["total_topics"] == 5


async def test_week_keeps_its_picks_when_the_served_run_changes(session, client, workspace):
    await add_run(session, fixture_results())
    frozen = (await client.get(WEEK)).json()
    later = datetime(2026, 12, 1, tzinfo=UTC)
    await add_run(session, fixture_results()[2:], finished_at=later)

    after = (await client.get(WEEK)).json()

    assert [p["opportunity"]["id"] for p in after["picks"]] == [
        p["opportunity"]["id"] for p in frozen["picks"]
    ]


async def test_slots_follow_the_current_profile(session, client, workspace):
    await add_run(session, fixture_results())

    slots = (await client.get(WEEK)).json()["slots"]

    assert [(s["day"], s["date"], s["format"]) for s in slots] == [
        ("mon", "2026-11-30", "short_video"),
        ("wed", "2026-12-02", "carousel"),
        ("fri", "2026-12-04", "short_video"),
    ]
    assert all(s["entry"] is None and s["channel"] == "instagram" for s in slots)

    two_days = THIRTY_X_PROFILE.model_copy(
        update={
            "publishing_days": [
                PublishingDay(
                    day=Weekday.TUE, channel=BriefPlatform.LINKEDIN, format=BriefFormat.POST
                ),
                PublishingDay(
                    day=Weekday.THU, channel=BriefPlatform.LINKEDIN, format=BriefFormat.POST
                ),
            ]
        }
    )
    await save_profile(session, workspace.id, two_days, created_by=USER_ID, expected_version=1)

    slots = (await client.get(WEEK)).json()["slots"]

    assert [(s["day"], s["date"]) for s in slots] == [("tue", "2026-12-01"), ("thu", "2026-12-03")]


async def test_week_with_fewer_topics_than_days_says_so(session, client, workspace):
    await add_run(session, fixture_results()[:2])

    week = (await client.get(WEEK)).json()

    assert len(week["picks"]) == 2 and week["target_count"] == 3


async def test_week_is_public_but_reports_can_edit(session, client, workspace):
    await add_run(session, fixture_results())

    anonymous = await client.get(WEEK)
    member = await client.get(WEEK, headers=MEMBER)

    assert anonymous.status_code == 200 and anonymous.json()["can_edit"] is False
    assert member.json()["can_edit"] is True


async def test_week_without_served_run_is_503(client, workspace):
    response = await client.get(WEEK)

    assert response.status_code == 503
    assert response.json()["detail"] == "Todavía no hay temas analizados"
