import json
from pathlib import Path

from schemas.profile import (
    ProfileComponents,
    ProfileResponse,
    ProfileSocialLinkItem,
    ProfileSocialLinksComponent,
)

SNAPSHOT_PATH = Path(__file__).resolve().parent.parent / "data" / "profile_snapshot.json"


def _clean_url(value: str | None) -> str | None:
    if value is None:
        return None
    trimmed = value.strip()
    return trimmed if trimmed else None


def _normalize_components(raw: ProfileComponents) -> ProfileComponents:
    resume = raw.resume
    if resume is not None and not _clean_url(resume.file_url):
        resume = None

    social_items: list[ProfileSocialLinkItem] = []
    if raw.social_links is not None:
        for item in raw.social_links.items:
            url = _clean_url(item.url)
            if not url:
                continue
            social_items.append(item.model_copy(update={"url": url}))

    social_links = ProfileSocialLinksComponent(items=social_items) if social_items else None

    availability = raw.availability
    if availability is not None:
        status = availability.status.strip()
        if not status:
            availability = None
        else:
            detail = availability.detail.strip() if availability.detail else None
            availability = availability.model_copy(update={"status": status, "detail": detail or None})

    contact_cta = raw.contact_cta
    if contact_cta is not None:
        href = _clean_url(contact_cta.href)
        if not href:
            contact_cta = None
        else:
            label = contact_cta.label.strip() or "Contact"
            contact_cta = contact_cta.model_copy(update={"href": href, "label": label})

    return ProfileComponents(
        resume=resume,
        social_links=social_links,
        availability=availability,
        contact_cta=contact_cta,
    )


def get_profile_snapshot() -> ProfileResponse:
    raw = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    payload = ProfileResponse.model_validate(raw)
    return ProfileResponse(components=_normalize_components(payload.components))