from fastapi import APIRouter, Depends, HTTPException, status

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot, HeroContent
from services.cms_api import get_hero

router = APIRouter(tags=["hero"])


@router.get("/hero", response_model=HeroContent)
def read_hero(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> HeroContent:
    hero = get_hero(snapshot)
    if hero is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hero section is not published",
        )
    return hero