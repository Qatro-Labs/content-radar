"""Listado del calendario y su exportación a CSV e iCal."""

import datetime as dt

from app.jobs.seed_workspace import THIRTY_X_PROFILE
from app.schemas.editorial import BriefFormat, BriefPlatform
from app.schemas.profile import PublishingDay, Weekday
from app.services.calendar_export import ExportRow, entries_to_ics, rows_to_csv
from app.services.workspaces import save_profile
from tests.test_auth import USER_ID
from tests.test_calendar import CALENDAR, MEMBER, week_with_brief_topic
from tests.test_calendar import briefers as briefers  # noqa: F401 — fixtures compartidas
from tests.test_calendar import client as client  # noqa: F401
from tests.test_week import NOW
from tests.test_week import workspace as workspace  # noqa: F401


def row(topic: str, **overrides) -> ExportRow:
    values = {
        "entry_id": 7,
        "date": dt.date(2026, 12, 2),
        "day": Weekday.WED,
        "topic": topic,
        "format": BriefFormat.CAROUSEL,
        "channel": BriefPlatform.INSTAGRAM,
        "status": "Brief listo",
        "angle": None,
        "hook": None,
    }
    return ExportRow(**(values | overrides))


async def schedule(client, pick_id: int, day: str) -> dict:
    response = await client.post(CALENDAR, json={"pick_id": pick_id, "day": day}, headers=MEMBER)
    assert response.status_code == 201
    return response.json()


async def test_upcoming_lists_this_week_with_empty_slots(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = await schedule(client, pick["id"], "fri")

    weeks = (await client.get(CALENDAR, params={"tab": "upcoming"})).json()["weeks"]

    assert [w["week_start"] for w in weeks] == ["2026-11-30"]
    rows = weeks[0]["rows"]
    # El lunes ya pasó (hoy es miércoles 2): no es «próximo».
    assert [(r["date"], r["entry"] and r["entry"]["id"]) for r in rows] == [
        ("2026-12-02", None),
        ("2026-12-04", entry["id"]),
    ]


async def test_published_tab_only_lists_published_entries(session, client, workspace):
    picks = (await week_with_brief_topic(session, client))["picks"]
    first = await schedule(client, picks[0]["id"], "wed")
    await schedule(client, picks[1]["id"], "fri")
    await client.patch(f"{CALENDAR}/{first['id']}", json={"published": True}, headers=MEMBER)

    published = (await client.get(CALENDAR, params={"tab": "published"})).json()["weeks"]
    upcoming = (await client.get(CALENDAR, params={"tab": "upcoming"})).json()["weeks"]

    assert [r["entry"]["id"] for w in published for r in w["rows"]] == [first["id"]]
    assert first["id"] not in [r["entry"] and r["entry"]["id"] for w in upcoming for r in w["rows"]]


async def test_entry_on_a_day_no_longer_in_the_profile_still_listed(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    entry = await schedule(client, pick["id"], "fri")
    only_wed = THIRTY_X_PROFILE.model_copy(
        update={
            "publishing_days": [
                PublishingDay(
                    day=Weekday.WED, channel=BriefPlatform.INSTAGRAM, format=BriefFormat.CAROUSEL
                )
            ]
        }
    )
    await save_profile(session, workspace.id, only_wed, created_by=USER_ID, expected_version=1)

    rows = (await client.get(CALENDAR, params={"tab": "all"})).json()["weeks"][0]["rows"]

    listed = [r["entry"] for r in rows if r["entry"]]
    assert [e["id"] for e in listed] == [entry["id"]] and listed[0]["outside_profile"] is True


def test_csv_quotes_commas_quotes_and_newlines():
    text = rows_to_csv([row('IA, "agentes"\ny empresas')])

    lines = text.lstrip("﻿").splitlines()
    assert lines[0] == "fecha,día,tema,formato,canal,estado"
    assert text.lstrip("﻿").split("\r\n")[1] == (
        '2026-12-02,Mié,"IA, ""agentes""\ny empresas",Carrusel,Instagram,Brief listo'
    )
    assert text.startswith("﻿")


def test_csv_neutralizes_formula_prefixes():
    text = rows_to_csv([row('=HYPERLINK("http://x")'), row("+1"), row("-1"), row("@a")])

    body = text.lstrip("﻿").split("\r\n")[1:5]
    assert [line.split(",")[2] for line in body] == [
        '"\'=HYPERLINK(""http://x"")"',
        "'+1",
        "'-1",
        "'@a",
    ]


def test_ics_escapes_commas_semicolons_and_newlines_and_folds_long_lines():
    text = entries_to_ics(
        [row("IA; agentes, empresas", angle="Línea uno\nLínea dos " + "x" * 120)], NOW
    )

    assert text.startswith("BEGIN:VCALENDAR\r\n") and text.endswith("END:VCALENDAR\r\n")
    assert "SUMMARY:Carrusel · IA\\; agentes\\, empresas\r\n" in text
    assert "DTSTART;VALUE=DATE:20261202\r\n" in text and "DTEND;VALUE=DATE:20261203\r\n" in text
    assert "UID:calendar-7@30x-signal\r\n" in text
    assert "Línea uno\\nLínea dos" in text.replace("\r\n ", "")
    assert all(len(line.encode()) <= 75 for line in text.split("\r\n"))


async def test_exports_are_public_for_the_demo_workspace(session, client, workspace):
    pick = (await week_with_brief_topic(session, client))["picks"][0]
    await schedule(client, pick["id"], "fri")

    csv_response = await client.get(f"{CALENDAR}.csv", params={"tab": "all"})
    ics_response = await client.get(f"{CALENDAR}.ics", params={"tab": "all"})

    assert csv_response.status_code == 200
    assert csv_response.headers["content-type"].startswith("text/csv")
    assert "attachment" in csv_response.headers["content-disposition"]
    assert ics_response.headers["content-type"].startswith("text/calendar")
    assert ics_response.text.count("BEGIN:VEVENT") == 1
