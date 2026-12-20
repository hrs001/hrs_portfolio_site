import json
from functools import lru_cache
from pathlib import Path

from schemas.beyond import BeyondResponse
from services.inspiration_image_resolver import (
    NoOpInspirationImageResolver,
    enrich_inspiration_covers,
)

SNAPSHOT_PATH = Path(__file__).resolve().parent.parent / "data" / "beyond_snapshot.json"


@lru_cache
def get_beyond_snapshot() -> BeyondResponse:
    raw = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    data = BeyondResponse.model_validate(raw)
    resolver = NoOpInspirationImageResolver()
    inspiration = enrich_inspiration_covers(list(data.inspiration), resolver)
    return data.model_copy(update={"inspiration": inspiration})