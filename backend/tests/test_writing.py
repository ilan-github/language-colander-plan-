import pytest

from app import create_app, writing


@pytest.fixture
def keyed_client():
    app = create_app({"TESTING": True, "ANTHROPIC_API_KEY": "test-key"})
    return app.test_client()


def test_not_configured_without_api_key(client):
    response = client.post("/writing/check", json={"text": "Bom dia"})
    assert response.status_code == 503


@pytest.mark.parametrize(
    "body",
    [
        None,
        [],
        {},
        {"text": "  "},
        {"text": 5},
        {"text": "a" * 1501},
        {"text": "ola", "question": 3},
    ],
)
def test_rejects_bad_input(keyed_client, body):
    response = keyed_client.post("/writing/check", json=body)
    assert response.status_code == 400


def test_returns_correction(keyed_client, monkeypatch):
    seen = {}

    def fake(api_key, model, text, question):
        seen.update(api_key=api_key, model=model, text=text, question=question)
        return {
            "corrected": " Chamo-me Ana. ",
            "tips": ["a", "b", "c", 4],
            "praise": "Nice",
            "focus": {"wrong": " chamo me ", "right": "chamo-me", "why": "Hyphen"},
        }

    monkeypatch.setattr(writing, "call_model", fake)
    response = keyed_client.post(
        "/writing/check", json={"text": " Chamo me Ana. ", "question": "Como se chama?"}
    )

    assert response.status_code == 200
    expected = {
        "corrected": "Chamo-me Ana.",
        "tips": ["a", "b"],
        "praise": "Nice",
        "focus": {"wrong": "chamo me", "right": "chamo-me", "why": "Hyphen"},
    }
    assert response.get_json() == expected
    assert seen == {
        "api_key": "test-key",
        "model": "claude-haiku-4-5",
        "text": "Chamo me Ana.",
        "question": "Como se chama?",
    }


@pytest.mark.parametrize("focus", [None, "x", {}, {"wrong": "a", "right": "", "why": "c"}])
def test_invalid_focus_becomes_null(keyed_client, monkeypatch, focus):
    result = {"corrected": "Bom dia.", "tips": [], "praise": "", "focus": focus}
    monkeypatch.setattr(writing, "call_model", lambda *args: result)
    response = keyed_client.post("/writing/check", json={"text": "Bom dia."})
    assert response.get_json()["focus"] is None


def test_service_failure_is_a_502(keyed_client, monkeypatch):
    def boom(*args):
        raise writing.CorrectionError("down")

    monkeypatch.setattr(writing, "call_model", boom)
    response = keyed_client.post("/writing/check", json={"text": "Bom dia"})
    assert response.status_code == 502
    assert "down" not in response.get_data(as_text=True)
