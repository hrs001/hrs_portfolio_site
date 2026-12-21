from fastapi import APIRouter, Depends, HTTPException, status

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot, FeaturedWorkContent
from services.cms_api import get_featured_work

router = APIRouter(tags=["featured-work"])


@router.get("/featured-work", response_model=FeaturedWorkContent)
def read_featured_work(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> FeaturedWorkContent:
    content = get_featured_work(snapshot)
    if content is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Featured Work section is not published",
        )
    return content