import os

import pytest
from sqlalchemy import create_engine, text


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


@pytest.mark.skipif(not os.environ.get("DATABASE_URL"), reason="needs a database")
def test_health_db(client):
    response = client.get("/health/db")
    assert response.status_code == 200


@pytest.mark.skipif(not os.environ.get("DATABASE_URL"), reason="needs a database")
def test_app_role_cannot_bypass_row_level_security():
    engine = create_engine(os.environ["DATABASE_URL"])
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user")
        ).one()
    assert row.rolsuper is False
    assert row.rolbypassrls is False
