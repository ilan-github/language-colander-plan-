import os

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.exc import IntegrityError

needs_db = pytest.mark.skipif(not os.environ.get("DATABASE_URL"), reason="needs a database")

LESSON_TABLES = ["lessons", "lesson_lines", "lesson_words", "lesson_notes", "lesson_vocab"]


@pytest.fixture
def conn():
    engine = create_engine(os.environ["DATABASE_URL"])
    with engine.connect() as connection:
        yield connection
        connection.rollback()


@needs_db
@pytest.mark.parametrize("table", LESSON_TABLES)
def test_app_role_can_read_lesson_tables(conn, table):
    conn.execute(text(f"SELECT 1 FROM {table} LIMIT 1"))


@needs_db
def test_lesson_type_is_restricted(conn):
    with pytest.raises(IntegrityError):
        conn.execute(
            text(
                "INSERT INTO lessons (id, number, type, register, language, title_pt, title_en) "
                "VALUES ('x', 999, 'bogus', 'formal', 'pt-PT', 'a', 'b')"
            )
        )
