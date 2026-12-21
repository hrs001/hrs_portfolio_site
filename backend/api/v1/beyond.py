from fastapi import APIRouter, Depends, HTTPException, status

from core.cms_deps import require_cms_snapshot
from schemas.beyond import BeyondResponse
from schemas.cms_content import CmsContentSnapshot
from services.cms_api import get_beyond

router = APIRouter(prefix="/beyond", tags=["beyond"])


@router.get("", response_model=BeyondResponse)
def read_beyond(
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> BeyondResponse:
    beyond = get_beyond(snapshot)
    if beyond is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Beyond section is not published",
        )
    return beyond