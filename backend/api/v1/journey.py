from fastapi import APIRouter, Depends, HTTPException, status

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot, JourneyContent
from services.cms_api import get_journey

router = APIRouter(tags=["journey"])


@router.get("/journey", response_model=JourneyContent)
def read_journey(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> JourneyContent:
    journey = get_journey(snapshot)
    if journey is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journey section is not published",
        )
    return journey