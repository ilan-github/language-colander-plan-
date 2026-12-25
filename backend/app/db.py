from flask import Flask
from sqlalchemy import create_engine


def init_db(app: Flask) -> None:
    url = app.config.get("DATABASE_URL")
    app.extensions["db_engine"] = create_engine(url, pool_pre_ping=True) if url else None
