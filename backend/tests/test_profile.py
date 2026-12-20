import json
from pathlib import Path

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_get_profile_returns_components() -> None:
    response = client.get("/api/v1/profile")
    assert response.status_code == 200
    data = response.json()
    assert "components" in data
    components = data["components"]
    assert "resume" in components
    assert components["resume"]["file_url"]
    assert len(components["social_links"]["items"]) >= 1
    assert components["contact_cta"]["href"] == "#contact"
    assert components["availability"]["status"]


def test_profile_snapshot_omits_empty_urls(tmp_path: Path, monkeypatch) -> None:
    from services import profile_snapshot as mod

    path = tmp_path / "profile_snapshot.json"
    path.write_text(
        json.dumps(
            {
                "components": {
                    "resume": {"label": "Resume", "file_url": "  "},
                    "social_links": {
                        "items": [
                            {
                                "id": "x",
                                "platform": "github",
                                "label": "GitHub",
                                "url": "",
                                "sort_order": 1,
                            },
                            {
                                "id": "y",
                                "platform": "github",
                                "label": "GitHub",
                                "url": "https://github.com/ok",
                                "sort_order": 2,
                            },
                        ]
                    },
                    "contact_cta": {"label": "Contact", "href": "   "},
                }
            }
        ),
        encoding="utf-8",
    )
    monkeypatch.setattr(mod, "SNAPSHOT_PATH", path)
    payload = mod.get_profile_snapshot()
    assert payload.components.resume is None
    assert payload.components.contact_cta is None
    assert payload.components.social_links is not None
    assert len(payload.components.social_links.items) == 1
    assert payload.components.social_links.items[0].url == "https://github.com/ok"