"""Import lesson JSON files from content/lessons into the database.

Safe to run repeatedly: a lesson is matched by id, its own fields are updated and its
lines, words, notes and vocabulary are replaced. Nothing here commits; the caller does.
"""

import json
from decimal import Decimal
from pathlib import Path

from sqlalchemy.orm import Session

from .models import Lesson, LessonLine, LessonNote, LessonVocab, LessonWord

LESSON_TYPES = ("dialogue", "reading", "writing", "mission", "review")

# Keys stored in their own columns or tables. Everything else goes to Lesson.content.
NORMALISED_KEYS = {
    "id",
    "number",
    "type",
    "register",
    "language",
    "caricature",
    "title",
    "lines",
    "notes",
    "vocabulary",
}


class LessonFormatError(ValueError):
    pass


def find_lesson_files(content_dir: str | Path) -> list[Path]:
    return sorted(Path(content_dir).glob("lessons/**/lesson-*.json"))


def load_lesson_file(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise LessonFormatError(f"{path}: invalid JSON ({exc})") from exc


def _seconds(value) -> Decimal | None:
    return None if value is None else Decimal(str(value))


def _build_lines(raw_lines: list[dict]) -> list[LessonLine]:
    lines = []
    for position, raw in enumerate(raw_lines):
        words = [
            LessonWord(
                position=word_position,
                text=word["text"],
                start_s=_seconds(word.get("start")),
                end_s=_seconds(word.get("end")),
            )
            for word_position, word in enumerate(raw.get("words", []))
        ]
        lines.append(
            LessonLine(
                line_id=raw["id"],
                position=position,
                speaker=raw["speaker"],
                pt=raw["pt"],
                en=raw["en"],
                literal=raw.get("literal"),
                note_ids=raw.get("noteIds", []),
                audio_url=raw.get("audio"),
                words=words,
            )
        )
    return lines


def import_lesson(session: Session, data: dict) -> Lesson:
    lesson_id = data.get("id", "<no id>")
    try:
        lesson_type = data.get("type", "dialogue")  # lessons 1 and 2 have no type
        if lesson_type not in LESSON_TYPES:
            raise LessonFormatError(f"unknown lesson type {lesson_type!r}")

        lesson = session.get(Lesson, data["id"])
        if lesson is None:
            lesson = Lesson(id=data["id"])
            session.add(lesson)

        lesson.number = data["number"]
        lesson.type = lesson_type
        lesson.register = data["register"]
        lesson.language = data["language"]
        lesson.title_pt = data["title"]["pt"]
        lesson.title_en = data["title"]["en"]
        lesson.caricature = data.get("caricature")
        lesson.content = {k: v for k, v in data.items() if k not in NORMALISED_KEYS}

        # Flush the deletes first, or the unique (lesson, position) constraints would clash
        lesson.lines.clear()
        lesson.notes.clear()
        lesson.vocabulary.clear()
        session.flush()

        lesson.lines.extend(_build_lines(data.get("lines", [])))
        lesson.notes.extend(
            LessonNote(note_id=note["id"], position=position, en=note["en"])
            for position, note in enumerate(data.get("notes", []))
        )
        lesson.vocabulary.extend(
            LessonVocab(position=position, pt=item["pt"], en=item["en"])
            for position, item in enumerate(data.get("vocabulary", []))
        )
        session.flush()
    except KeyError as exc:
        raise LessonFormatError(f"lesson {lesson_id!r}: missing field {exc}") from exc
    return lesson


def import_lessons(session: Session, content_dir: str | Path) -> list[Lesson]:
    paths = find_lesson_files(content_dir)
    if not paths:
        raise LessonFormatError(f"no lesson files found under {Path(content_dir) / 'lessons'}")
    lessons = []
    for path in paths:
        try:
            lessons.append(import_lesson(session, load_lesson_file(path)))
        except LessonFormatError as exc:
            raise LessonFormatError(f"{path.name}: {exc}") from exc
    return lessons
