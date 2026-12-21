from fastapi import APIRouter, Depends

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot, NavigationContent
from services.cms_api import get_navigation

router = APIRouter(tags=["navigation"])


@router.get("/navigation", response_model=NavigationContent)
def read_navigation(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> NavigationContent:
    return get_navigation(snapshot)