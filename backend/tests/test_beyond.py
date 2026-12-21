from fastapi.testclient import TestClient

from main import app
from tests.cms_api_support import publish_minimal_cms_cache

client = TestClient(app)


def test_get_beyond_returns_structured_payload() -> None:
    publish_minimal_cms_cache()
    response = client.get("/api/v1/beyond")
    assert response.status_code == 200
    data = response.json()
    assert "philosophy" in data
    assert "interests" in data
    assert "inspiration" in data
    assert "terminal_closing" in data
    assert data["experience_background"] == {
        "image_url": "/images/beyond-backdrop.jpg",
        "image_alt": "Beyond section backdrop",
    }
    assert data["contact_section_intro"] == "Contact intro plain text"