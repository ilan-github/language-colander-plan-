import os
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.importer import import_lessons

CONTENT_DIR = Path(os.environ.get("CONTENT_DIR") or Path(__file__).resolve().parents[2] / "content")

needs_db = pytest.mark.skipif(
    not (os.environ.get("DATABASE_URL") and os.environ.get("MIGRATION_DATABASE_URL")),
    reason="needs a database",
)


@pytest.fixture(scope="module")
def seeded():
    engine = create_engine(os.environ["MIGRATION_DATABASE_URL"])
    with Session(engine) as session:
        import_lessons(session, CONTENT_DIR)
        session.commit()
    engine.dispose()


@needs_db
def test_list_lessons(client, seeded):
    response = client.get("/lessons")

    assert response.status_code == 200
    lessons = response.get_json()
    assert [lesson["number"] for lesson in lessons] == [1, 2, 3, 4, 5, 6, 7]
    assert lessons[0] == {
        "id": "lesson-01",
        "number": 1,
        "type": "shadowing",
        "title": {"pt": "Muito prazer", "en": "Pleased to meet you"},
        "caricature": "lesson-01-caricature.png",
        "lineCount": 5,
    }
    assert {lesson["id"]: lesson["lineCount"] for lesson in lessons}["lesson-04"] == 0


@needs_db
def test_get_shadowing_lesson(client, seeded):
    response = client.get("/lessons/lesson-01")

    assert response.status_code == 200
    lesson = response.get_json()
    assert lesson["register"] == "formal"
    assert lesson["language"] == "pt-PT"
    assert len(lesson["lines"]) == 5
    assert len(lesson["notes"]) == 3
    assert {"pt": "bom dia", "en": "good morning"} in lesson["vocabulary"]

    first = lesson["lines"][0]
    assert first["id"] == "l1"
    assert first["speaker"] == "Rui Silva"
    assert first["pt"].startswith("Bom dia.")
    assert first["noteIds"] == ["n1"]
    assert first["audio"] is None
    assert first["words"][0] == {"text": "Bom", "start": None, "end": None}


@needs_db
def test_lines_and_words_keep_their_order(client, seeded):
    lesson = client.get("/lessons/lesson-01").get_json()

    assert [line["id"] for line in lesson["lines"]] == ["l1", "l2", "l3", "l4", "l5"]
    words = [w["text"] for w in lesson["lines"][1]["words"]]
    assert words == ["Chamo-me", "Inês", "Costa.", "Muito", "prazer."]


@needs_db
def test_get_lesson_without_lines_returns_its_content(client, seeded):
    lesson = client.get("/lessons/lesson-04").get_json()

    assert lesson["type"] == "writing"
    assert lesson["lines"] == []
    assert lesson["content"]["question"]["pt"] == "Como se chama? De onde é?"
    assert lesson["content"]["writingLines"] == 10


@needs_db
def test_unknown_lesson_is_404(client, seeded):
    response = client.get("/lessons/lesson-99")

    assert response.status_code == 404
    assert response.get_json() == {"error": "lesson not found"}


@needs_db
def test_lesson_id_is_treated_as_data_not_sql(client, seeded):
    response = client.get("/lessons/x'%20OR%20'1'='1")

    assert response.status_code == 404


@needs_db
@pytest.mark.parametrize("path", ["/lessons", "/lessons/lesson-01"])
def test_database_outage_returns_generic_503(app, path):
    app.extensions["db_engine"] = create_engine(
        "postgresql+psycopg://nobody:secret-password@127.0.0.1:1/none"
    )

    response = app.test_client().get(path)

    assert response.status_code == 503
    assert response.get_json() == {"error": "database unavailable"}
    assert "secret-password" not in response.get_data(as_text=True)


def test_returns_503_without_a_database(app):
    app.extensions["db_engine"] = None
    client = app.test_client()

    assert client.get("/lessons").status_code == 503
    assert client.get("/lessons/lesson-01").status_code == 503
