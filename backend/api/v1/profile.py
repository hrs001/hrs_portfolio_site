from fastapi import APIRouter, Depends, HTTPException, status

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot
from schemas.profile import ProfileResponse
from services.cms_api import get_profile_response

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileResponse)
def read_profile(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> ProfileResponse:
    profile = get_profile_response(snapshot)
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile section is not published",
        )
    return profile