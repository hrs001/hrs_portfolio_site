from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_get_beyond_returns_structured_payload() -> None:
    response = client.get("/api/v1/beyond")
    assert response.status_code == 200
    data = response.json()
    assert "philosophy" in data
    assert "interests" in data
    assert "inspiration" in data
    assert "terminal_closing" in data