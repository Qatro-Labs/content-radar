import httpx
import pytest

from app.collectors.usage import UsageMeter
from app.core.config import Settings
from app.jobs import collect
from app.jobs.collect import parse_exclusions, without_excluded
from app.models import Source


def source(platform: str, kind: str, name: str) -> Source:
    return Source(platform=platform, kind=kind, external_id=name, name=name, segment="tech")


def test_excluding_youtube_searches_keeps_youtube_channels():
    sources = [
        source("youtube", "channel", "OpenAI"),
        source("youtube", "query", "YouTube Shorts · AI agents (global)"),
        source("hackernews", "query", "HN · LLM"),
    ]
    kept = without_excluded(sources, parse_exclusions(["youtube:query"]))
    assert [s.name for s in kept] == ["OpenAI", "HN · LLM"]


def test_no_exclusions_keeps_everything():
    sources = [source("youtube", "query", "Shorts"), source("hackernews", "query", "HN · LLM")]
    assert without_excluded(sources, parse_exclusions(None)) == sources


@pytest.mark.parametrize(
    ("token", "expected"), [("", set()), ("t", {"tiktok", "reddit", "instagram"})]
)
async def test_tiktok_reddit_and_instagram_need_the_treg_token(monkeypatch, token, expected):
    settings = Settings(treg_token=token, youtube_api_key="", twitterapi_api_key="")
    monkeypatch.setattr(collect, "get_settings", lambda: settings)
    async with httpx.AsyncClient() as http:
        collectors = collect.build_collectors(http, UsageMeter())

    assert set(collectors) & {"tiktok", "reddit", "instagram"} == expected
    assert {"hackernews", "rss"} <= set(collectors)  # the rest still runs
