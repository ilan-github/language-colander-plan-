import copy
import os
from pathlib import Path

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.importer import (
    LessonFormatError,
    find_lesson_files,
    import_lesson,
    import_lessons,
    load_lesson_file,
)
from app.models import Lesson, LessonLine, LessonNote, LessonVocab, LessonWord

CONTENT_DIR = Path(os.environ.get("CONTENT_DIR") or Path(__file__).resolve().parents[2] / "content")

needs_db = pytest.mark.skipif(
    not os.environ.get("MIGRATION_DATABASE_URL"), reason="needs a database"
)


@pytest.fixture
def session():
    engine = create_engine(os.environ["MIGRATION_DATABASE_URL"])
    with Session(engine) as db:
        yield db
        db.rollback()
    engine.dispose()


def _counts(session):
    return {
        model.__name__: session.scalar(select(func.count()).select_from(model))
        for model in (Lesson, LessonLine, LessonWord, LessonNote, LessonVocab)
    }


def test_finds_all_seven_lesson_files():
    files = find_lesson_files(CONTENT_DIR)
    assert [f.name for f in files] == [f"lesson-0{n}.json" for n in range(1, 8)]


@needs_db
def test_imports_every_lesson_type(session):
    import_lessons(session, CONTENT_DIR)

    types = dict(session.execute(select(Lesson.id, Lesson.type)).all())
    assert types == {
        "lesson-01": "shadowing",
        "lesson-02": "shadowing",
        "lesson-03": "reading",
        "lesson-04": "writing",
        "lesson-05": "mission",
        "lesson-06": "mission",
        "lesson-07": "review",
    }


@needs_db
def test_shadowing_lesson_is_normalised(session):
    import_lessons(session, CONTENT_DIR)

    lesson = session.get(Lesson, "lesson-01")
    assert (lesson.number, lesson.title_pt, lesson.title_en) == (
        1,
        "Muito prazer",
        "Pleased to meet you",
    )
    assert len(lesson.lines) == 5
    assert len(lesson.notes) == 3
    assert len(lesson.vocabulary) == 4

    first = lesson.lines[0]
    assert first.speaker == "Rui Silva"
    assert first.note_ids == ["n1"]
    assert first.audio_url is None
    assert [w.text for w in first.words][:2] == ["Bom", "dia."]
    assert first.words[0].start_s is None


@needs_db
def test_other_lesson_types_keep_their_own_fields(session):
    import_lessons(session, CONTENT_DIR)

    reading = session.get(Lesson, "lesson-03")
    assert len(reading.lines) == 12
    assert all(not line.words for line in reading.lines)
    assert "mission" in reading.content

    writing = session.get(Lesson, "lesson-04")
    assert writing.lines == []
    assert writing.content["question"]["pt"] == "Como se chama? De onde é?"
    assert writing.content["writingLines"] == 10
    assert "title" not in writing.content


@needs_db
def test_running_twice_creates_no_duplicates(session):
    import_lessons(session, CONTENT_DIR)
    first = _counts(session)
    import_lessons(session, CONTENT_DIR)

    assert _counts(session) == first
    assert first["Lesson"] == 7


@needs_db
def test_reimport_updates_changed_lesson(session):
    data = load_lesson_file(CONTENT_DIR / "lessons" / "lesson1" / "lesson-01.json")
    import_lesson(session, data)

    changed = copy.deepcopy(data)
    changed["title"]["en"] = "Nice to meet you"
    changed["lines"] = changed["lines"][:2]
    changed["lines"][0]["words"][0]["start"] = 0.25
    import_lesson(session, changed)

    lesson = session.get(Lesson, "lesson-01")
    assert lesson.title_en == "Nice to meet you"
    assert len(lesson.lines) == 2
    assert float(lesson.lines[0].words[0].start_s) == 0.25


@needs_db
@pytest.mark.parametrize(
    "mutate, message",
    [
        (lambda d: d.pop("register"), "register"),
        (lambda d: d.pop("type"), "type"),
        (lambda d: d.update(type="bogus"), "unknown lesson type"),
        (lambda d: d["title"].pop("en"), "en"),
    ],
)
def test_bad_lesson_is_rejected_with_a_clear_error(session, mutate, message):
    data = load_lesson_file(CONTENT_DIR / "lessons" / "lesson1" / "lesson-01.json")
    mutate(data)

    with pytest.raises(LessonFormatError, match=message):
        import_lesson(session, data)


def test_empty_content_dir_is_an_error(tmp_path):
    with pytest.raises(LessonFormatError, match="no lesson files"):
        import_lessons(None, tmp_path)


@needs_db
def test_cli_command_imports_and_reports(app):
    runner = app.test_cli_runner()
    app.config["MIGRATION_DATABASE_URL"] = os.environ["MIGRATION_DATABASE_URL"]

    result = runner.invoke(args=["import-lessons", "--content-dir", str(CONTENT_DIR)])

    assert result.exit_code == 0, result.output
    assert "lesson-01  shadowing 5 lines  Pleased to meet you" in result.output
    assert "Imported 7 lessons" in result.output


def test_cli_command_fails_cleanly_without_content(app, tmp_path):
    app.config["MIGRATION_DATABASE_URL"] = "postgresql+psycopg://unused"

    result = app.test_cli_runner().invoke(args=["import-lessons", "--content-dir", str(tmp_path)])

    assert result.exit_code != 0
    assert "no lesson files" in result.output
