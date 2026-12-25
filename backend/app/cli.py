import click
from flask import current_app
from flask.cli import with_appcontext
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from .importer import LessonFormatError, import_lessons


@click.command("import-lessons")
@click.option(
    "--content-dir", default=None, help="Folder that contains lessons/ (default: CONTENT_DIR)"
)
@with_appcontext
def import_lessons_command(content_dir: str | None) -> None:
    """Import lesson JSON files into the database. Safe to run more than once."""
    content_dir = content_dir or current_app.config["CONTENT_DIR"]
    url = current_app.config["MIGRATION_DATABASE_URL"]
    if not url:
        raise click.ClickException("MIGRATION_DATABASE_URL is not set")

    engine = create_engine(url)
    try:
        with Session(engine) as session:
            lessons = import_lessons(session, content_dir)
            # Read the fields before commit, which expires the loaded objects
            summary = [
                f"{lesson.id}  {lesson.type:<9} {len(lesson.lines)} lines  {lesson.title_en}"
                for lesson in lessons
            ]
            session.commit()
    except LessonFormatError as exc:
        raise click.ClickException(str(exc)) from exc
    finally:
        engine.dispose()

    for line in summary:
        click.echo(line)
    click.echo(f"Imported {len(summary)} lessons from {content_dir}")
