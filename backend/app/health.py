from flask import Blueprint, current_app, jsonify
from sqlalchemy import text

bp = Blueprint("health", __name__)


@bp.get("/health")
def health():
    return jsonify(status="ok")


@bp.get("/health/db")
def health_db():
    engine = current_app.extensions.get("db_engine")
    if engine is None:
        return jsonify(status="error", detail="database not configured"), 503
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        current_app.logger.exception("database health check failed")
        return jsonify(status="error"), 503
    return jsonify(status="ok")
