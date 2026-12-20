from fastapi import APIRouter, Request

from fastapi import Depends

from core.deps import get_contact_service
from schemas.contact import ContactMessageCreate, ContactMessageStored
from services.contact_service import ContactService

router = APIRouter(prefix="/contact", tags=["contact"])


def _client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


@router.post("/messages", response_model=ContactMessageStored)
def submit_contact_message(
    payload: ContactMessageCreate,
    request: Request,
    service: ContactService = Depends(get_contact_service),
) -> ContactMessageStored:
    return service.submit(payload, _client_key(request))