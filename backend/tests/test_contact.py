from fastapi.testclient import TestClient

from core.deps import get_contact_service
from main import app
from services.contact_service import ContactService
from services.contact_rate_limiter import InMemoryRateLimiter
from services.contact_storage import InMemoryContactStorage
from services.email_notifier import NoOpEmailNotifier

client = TestClient(app)


def _fresh_service() -> ContactService:
    return ContactService(
        InMemoryContactStorage(),
        NoOpEmailNotifier(),
        InMemoryRateLimiter(max_requests=100, window_seconds=3600),
    )


def test_contact_message_stored() -> None:
    app.dependency_overrides[get_contact_service] = lambda: _fresh_service()
    try:
        response = client.post(
            "/api/v1/contact/messages",
            json={
                "name": "Test User",
                "email": "test@example.com",
                "message": "Hello from pytest",
            },
        )
        assert response.status_code == 200
        body = response.json()
        assert body["stored"] is True
    finally:
        app.dependency_overrides.clear()


def test_contact_honeypot_silent_success() -> None:
    app.dependency_overrides[get_contact_service] = lambda: _fresh_service()
    try:
        response = client.post(
            "/api/v1/contact/messages",
            json={
                "name": "Bot",
                "email": "bot@example.com",
                "message": "spam",
                "website": "https://spam.example",
            },
        )
        assert response.status_code == 200
        assert response.json()["stored"] is True
    finally:
        app.dependency_overrides.clear()


def test_contact_validation_rejects_empty_message() -> None:
    response = client.post(
        "/api/v1/contact/messages",
        json={"name": "A", "email": "bad", "message": ""},
    )
    assert response.status_code == 422