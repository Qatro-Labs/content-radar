from dataclasses import replace

from app.intelligence.pieces import (
    NUMBERS_DROPPED_NOTE,
    TITLE_DROPPED_NOTE,
    PieceBlockParts,
    PieceParts,
    check_piece,
)

URL = "https://example.com/a"
OTHER = "https://example.com/b"
NUMBERS = {"12", "30"}


BASE = PieceParts(
    title="Agentes en tu operación",
    blocks=[PieceBlockParts("Párrafo 1", "Se publicaron 12 piezas. Pocas muestran casos.", None)],
    caption=None,
    hashtags=["#IA", "automatización"],
    sources=[URL],
)


def check(parts: PieceParts, *, with_hashtags: bool = True):
    return check_piece(parts, sent_urls={URL}, numbers=NUMBERS, with_hashtags=with_hashtags)


def test_supported_piece_passes_whole():
    checked = check(BASE)

    assert checked is not None
    assert checked.blocks[0].text == "Se publicaron 12 piezas. Pocas muestran casos."
    assert checked.hashtags == ["IA", "automatización"]
    assert checked.sources == [URL]
    assert checked.notes == []


def test_sentence_with_unobserved_number_is_dropped_and_noted():
    block = PieceBlockParts("Párrafo 1", "El 70 % ya delega. Pocas muestran casos.", "Sube un 40 %")
    checked = check(replace(BASE, blocks=[block]))

    assert checked is not None
    assert checked.blocks[0].text == "Pocas muestran casos."
    assert checked.blocks[0].on_screen is None
    assert checked.notes == [NUMBERS_DROPPED_NOTE.format(count=2)]


def test_block_left_empty_is_removed_and_no_blocks_means_no_piece():
    block = PieceBlockParts("Párrafo 1", "El 70 % ya delega.", None)

    assert check(replace(BASE, blocks=[block])) is None


def test_title_with_unobserved_number_is_dropped():
    checked = check(replace(BASE, title="5 claves para 2031"))

    assert checked is not None
    assert checked.title is None
    assert TITLE_DROPPED_NOTE in checked.notes


def test_only_sent_sources_and_no_hashtags_where_they_do_not_apply():
    checked = check(replace(BASE, sources=[URL, OTHER, URL]), with_hashtags=False)

    assert checked is not None
    assert checked.sources == [URL]
    assert checked.hashtags == []
