import json
from pathlib import Path

from schemas.profile import ProfileResponse

SNAPSHOT_PATH = Path(__file__).resolve().parent.parent / "data" / "profile_snapshot.json"


def get_profile_snapshot() -> ProfileResponse:
    from services.cms_api import normalize_profile_components

    raw = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    payload = ProfileResponse.model_validate(raw)
    return ProfileResponse(components=normalize_profile_components(payload.components))