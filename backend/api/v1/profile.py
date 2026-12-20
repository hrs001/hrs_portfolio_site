from fastapi import APIRouter

from schemas.profile import ProfileResponse
from services.profile_snapshot import get_profile_snapshot

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileResponse)
def read_profile() -> ProfileResponse:
    return get_profile_snapshot()