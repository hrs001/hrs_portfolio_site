from fastapi import APIRouter

from schemas.beyond import BeyondResponse
from services.beyond_snapshot import get_beyond_snapshot

router = APIRouter(prefix="/beyond", tags=["beyond"])


@router.get("", response_model=BeyondResponse)
def read_beyond() -> BeyondResponse:
    return get_beyond_snapshot()