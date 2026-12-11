"""Pieza escrita a partir de un brief guardado: la ruta, su caché, su coste y su comprobación."""

import pytest
from sqlalchemy import func, select

from app.api.routes.editorial import get_piece_writer
from app.editorial.evaluator import EvaluationError, LlmResult
from app.editorial.pieces import PieceBlockOutput, PieceInput, PieceOutput
from app.intelligence.pieces import NUMBERS_DROPPED_NOTE
from app.main import app
from app.models import LlmEvaluation, UsageEvent
from app.schemas.cost import Provider
from app.services.pieces import EDITORIAL_PIECE_OPERATION
from tests.test_auth import bearer, token
from tests.test_editorial_brief import body, seed
from tests.test_user_briefs import (
    BRIEF,
    BRIEFS,
    MEMBER,
    STRANGER,
    brief_in_other_workspace,
    client,  # noqa: F401  fixture
    configure,  # noqa: F401  fixture
    workspace,  # noqa: F401  fixture
)

SUPPORTED = "Ordena primero un proceso de tu operación."


class FakePieceWriter:
    model = "fake-draft"

    def __init__(self, text: str = SUPPORTED, *, fail: bool = False) -> None:
        self.text = text
        self.fail = fail
        self.calls = 0

    async def write(self, piece: PieceInput) -> LlmResult[PieceOutput]:
        self.calls += 1
        if self.fail:
            raise EvaluationError("stop_reason=max_tokens")
        output = PieceOutput(
            sources=[piece.evidence[0].url],
            title=None,
            blocks=[PieceBlockOutput(label="Párrafo 1", text=self.text, on_screen=None)],
            caption=None,
            hashtags=["#IA"],
        )
        return LlmResult(model=self.model, output=output, input_tokens=100, output_tokens=50)


@pytest.fixture
def writer(configure):  # noqa: F811
    configure()
    fake = FakePieceWriter()
    app.dependency_overrides[get_piece_writer] = lambda: fake
    return fake


async def saved_brief(session, client) -> int:  # noqa: F811
    opportunity_id = await seed(session)
    response = await client.post(BRIEF, json=body(opportunity_id), headers=MEMBER)
    return response.json()["id"]


def piece_url(brief_id: int) -> str:
    return f"{BRIEFS}/{brief_id}/piece"


async def count(session, model, *where) -> int:
    return await session.scalar(select(func.count()).select_from(model).where(*where)) or 0


async def test_member_gets_a_cached_piece_per_attempt(session, client, workspace, writer):  # noqa: F811
    brief_id = await saved_brief(session, client)

    first = await client.post(piece_url(brief_id), json={}, headers=MEMBER)
    again = await client.post(piece_url(brief_id), json={"attempt": 0}, headers=MEMBER)
    other = await client.post(piece_url(brief_id), json={"attempt": 1}, headers=MEMBER)

    assert first.status_code == again.status_code == other.status_code == 200
    piece = first.json()
    assert piece["brief_id"] == brief_id
    assert piece["blocks"] == [{"label": "Párrafo 1", "text": SUPPORTED, "on_screen": None}]
    assert piece["hashtags"] == ["IA"]
    assert again.json() == piece
    assert writer.calls == 2
    assert await count(session, UsageEvent, UsageEvent.provider == Provider.LLM_DRAFT.value) == 2


async def test_sentence_with_an_invented_number_is_removed(session, client, workspace, writer):  # noqa: F811
    writer.text = f"El 70 % ya delega. {SUPPORTED}"
    brief_id = await saved_brief(session, client)

    piece = (await client.post(piece_url(brief_id), json={}, headers=MEMBER)).json()

    assert piece["blocks"][0]["text"] == SUPPORTED
    assert piece["notes"] == [NUMBERS_DROPPED_NOTE.format(count=1)]


async def test_rejected_piece_is_502_and_not_cached(session, client, workspace, writer):  # noqa: F811
    writer.text = "El 70 % ya delega."
    brief_id = await saved_brief(session, client)

    response = await client.post(piece_url(brief_id), json={}, headers=MEMBER)

    assert response.status_code == 502
    operation = LlmEvaluation.operation == EDITORIAL_PIECE_OPERATION
    assert await count(session, LlmEvaluation, operation) == 0
    # El LLM cobra aunque se rechace.
    assert await count(session, UsageEvent, UsageEvent.provider == Provider.LLM_DRAFT.value) == 1


async def test_llm_failure_is_502(session, client, workspace, writer):  # noqa: F811
    writer.fail = True
    brief_id = await saved_brief(session, client)

    response = await client.post(piece_url(brief_id), json={}, headers=MEMBER)

    assert response.status_code == 502


@pytest.mark.parametrize(
    ("headers", "status"),
    [(None, 401), (STRANGER, 403)],
    ids=["anonymous", "stranger"],
)
async def test_only_the_team_gets_a_piece(session, client, workspace, writer, headers, status):  # noqa: F811
    brief_id = await saved_brief(session, client)

    response = await client.post(piece_url(brief_id), json={}, headers=headers)

    assert response.status_code == status
    assert writer.calls == 0


async def test_brief_of_another_workspace_is_404(session, client, workspace, writer):  # noqa: F811
    opportunity_id = await seed(session)
    foreign = await brief_in_other_workspace(session, opportunity_id)

    response = await client.post(piece_url(foreign), json={}, headers=MEMBER)

    assert response.status_code == 404
    assert writer.calls == 0


async def test_without_llm_is_503(session, client, workspace, writer):  # noqa: F811
    brief_id = await saved_brief(session, client)
    app.dependency_overrides[get_piece_writer] = lambda: None

    response = await client.post(piece_url(brief_id), json={}, headers=MEMBER)

    assert response.status_code == 503


async def test_attempt_out_of_range_is_422(session, client, workspace, writer):  # noqa: F811
    brief_id = await saved_brief(session, client)

    response = await client.post(piece_url(brief_id), json={"attempt": 99}, headers=bearer(token()))

    assert response.status_code == 422
