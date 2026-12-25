from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Lesson(Base):
    __tablename__ = "lessons"
    __table_args__ = (
        CheckConstraint(
            "type IN ('shadowing', 'reading', 'writing', 'mission', 'review')",
            name="ck_lessons_type",
        ),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    number: Mapped[int] = mapped_column(unique=True)
    type: Mapped[str] = mapped_column(String(16))
    register: Mapped[str] = mapped_column(String(16))
    language: Mapped[str] = mapped_column(String(8))
    title_pt: Mapped[str] = mapped_column(Text)
    title_en: Mapped[str] = mapped_column(Text)
    caricature: Mapped[str | None] = mapped_column(String(128))
    # Fields that only some lesson types have (mission, question, intro, ...), kept as imported
    content: Mapped[dict] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    lines: Mapped[list["LessonLine"]] = relationship(
        back_populates="lesson", order_by="LessonLine.position", cascade="all, delete-orphan"
    )
    notes: Mapped[list["LessonNote"]] = relationship(
        order_by="LessonNote.position", cascade="all, delete-orphan"
    )
    vocabulary: Mapped[list["LessonVocab"]] = relationship(
        order_by="LessonVocab.position", cascade="all, delete-orphan"
    )


class LessonLine(Base):
    __tablename__ = "lesson_lines"
    __table_args__ = (
        UniqueConstraint("lesson_id", "line_id", name="uq_lesson_lines_lesson_line"),
        UniqueConstraint("lesson_id", "position", name="uq_lesson_lines_lesson_position"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    lesson_id: Mapped[str] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"))
    line_id: Mapped[str] = mapped_column(String(16))
    position: Mapped[int]
    speaker: Mapped[str] = mapped_column(String(64))
    pt: Mapped[str] = mapped_column(Text)
    en: Mapped[str] = mapped_column(Text)
    literal: Mapped[str | None] = mapped_column(Text)
    note_ids: Mapped[list[str]] = mapped_column(ARRAY(String(16)), server_default=text("'{}'"))
    audio_url: Mapped[str | None] = mapped_column(Text)

    lesson: Mapped[Lesson] = relationship(back_populates="lines")
    words: Mapped[list["LessonWord"]] = relationship(
        order_by="LessonWord.position", cascade="all, delete-orphan"
    )


class LessonWord(Base):
    __tablename__ = "lesson_words"
    __table_args__ = (
        UniqueConstraint("line_pk", "position", name="uq_lesson_words_line_position"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    line_pk: Mapped[int] = mapped_column(ForeignKey("lesson_lines.id", ondelete="CASCADE"))
    position: Mapped[int]
    text: Mapped[str] = mapped_column(String(128))
    # Seconds from the start of the line's audio. Null until audio exists.
    start_s: Mapped[Decimal | None] = mapped_column(Numeric(8, 3))
    end_s: Mapped[Decimal | None] = mapped_column(Numeric(8, 3))


class LessonNote(Base):
    __tablename__ = "lesson_notes"
    __table_args__ = (
        UniqueConstraint("lesson_id", "note_id", name="uq_lesson_notes_lesson_note"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    lesson_id: Mapped[str] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"))
    note_id: Mapped[str] = mapped_column(String(16))
    position: Mapped[int]
    en: Mapped[str] = mapped_column(Text)


class LessonVocab(Base):
    __tablename__ = "lesson_vocab"
    __table_args__ = (UniqueConstraint("lesson_id", "position", name="uq_lesson_vocab_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    lesson_id: Mapped[str] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"))
    position: Mapped[int]
    pt: Mapped[str] = mapped_column(Text)
    en: Mapped[str] = mapped_column(Text)
