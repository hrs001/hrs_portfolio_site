from fastapi import APIRouter, Depends, HTTPException, status

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot, ProfileOverviewContent
from services.cms_api import get_profile_overview

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("/overview", response_model=ProfileOverviewContent)
def read_profile_overview(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> ProfileOverviewContent:
    overview = get_profile_overview(snapshot)
    if overview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile section is not published",
        )
    return overview