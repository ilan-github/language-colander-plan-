from flask import Blueprint, current_app, jsonify
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from .models import Lesson, LessonLine

bp = Blueprint("lessons", __name__)


def _seconds(value) -> float | None:
    return None if value is None else float(value)


def _summary(lesson: Lesson, line_count: int) -> dict:
    return {
        "id": lesson.id,
        "number": lesson.number,
        "type": lesson.type,
        "title": {"pt": lesson.title_pt, "en": lesson.title_en},
        "caricature": lesson.caricature,
        "lineCount": line_count,
    }


def _detail(lesson: Lesson) -> dict:
    return {
        "id": lesson.id,
        "number": lesson.number,
        "type": lesson.type,
        "register": lesson.register,
        "language": lesson.language,
        "title": {"pt": lesson.title_pt, "en": lesson.title_en},
        "caricature": lesson.caricature,
        "lines": [
            {
                "id": line.line_id,
                "speaker": line.speaker,
                "pt": line.pt,
                "en": line.en,
                "literal": line.literal,
                "noteIds": line.note_ids,
                "audio": line.audio_url,
                "words": [
                    {"text": w.text, "start": _seconds(w.start_s), "end": _seconds(w.end_s)}
                    for w in line.words
                ],
            }
            for line in lesson.lines
        ],
        "notes": [{"id": n.note_id, "en": n.en} for n in lesson.notes],
        "vocabulary": [{"pt": v.pt, "en": v.en} for v in lesson.vocabulary],
        # Fields specific to the lesson type, for example mission, question or intro
        "content": lesson.content,
    }


def _engine():
    return current_app.extensions.get("db_engine")


@bp.errorhandler(SQLAlchemyError)
def database_error(exc):
    current_app.logger.exception("database error")
    return jsonify(error="database unavailable"), 503


@bp.get("/lessons")
def list_lessons():
    engine = _engine()
    if engine is None:
        return jsonify(error="database not configured"), 503

    with Session(engine) as session:
        line_counts = (
            select(LessonLine.lesson_id, func.count().label("n"))
            .group_by(LessonLine.lesson_id)
            .subquery()
        )
        rows = session.execute(
            select(Lesson, func.coalesce(line_counts.c.n, 0))
            .outerjoin(line_counts, line_counts.c.lesson_id == Lesson.id)
            .order_by(Lesson.number)
        ).all()
        return jsonify([_summary(lesson, count) for lesson, count in rows])


@bp.get("/lessons/<lesson_id>")
def get_lesson(lesson_id: str):
    engine = _engine()
    if engine is None:
        return jsonify(error="database not configured"), 503

    with Session(engine) as session:
        lesson = session.scalar(
            select(Lesson)
            .where(Lesson.id == lesson_id)
            .options(
                selectinload(Lesson.lines).selectinload(LessonLine.words),
                selectinload(Lesson.notes),
                selectinload(Lesson.vocabulary),
            )
        )
        if lesson is None:
            return jsonify(error="lesson not found"), 404
        return jsonify(_detail(lesson))
