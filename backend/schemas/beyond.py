from typing import Literal

from pydantic import BaseModel, Field


class PhilosophyItem(BaseModel):
    id: str
    variant: Literal["quote", "principle"]
    title: str | None = None
    body: str
    emphasis: list[str] = Field(default_factory=list)
    image_url: str | None = None
    image_alt: str | None = None
    icon: str | None = None
    sort_order: int = 0


class InterestItem(BaseModel):
    interest_id: str
    title: str
    description: str
    image_url: str | None = None
    image_alt: str | None = None
    icon: str
    layout_variant: Literal["default", "wide", "tall", "feature"] = "default"
    sort_order: int = 0


class InspirationItem(BaseModel):
    id: str
    title: str
    category: str
    attribution: str | None = None
    cover_image_url: str | None = None
    cover_image_alt: str | None = None
    display_cover_url: str | None = None
    description: str | None = None
    reflection: str | None = None
    url: str | None = None
    sort_order: int = 0


class SocialLinkItem(BaseModel):
    id: str
    platform: str
    label: str
    url: str
    icon: str | None = None
    sort_order: int = 0


class PersonalResourceItem(BaseModel):
    id: str
    title: str
    description: str | None = None
    url: str
    category: str | None = None
    document_type: str | None = None
    sort_order: int = 0


class ContactMethodItem(BaseModel):
    id: str
    kind: str
    label: str
    value: str
    sort_order: int = 0


class BeyondContactInfo(BaseModel):
    email: str | None = None
    methods: list[ContactMethodItem] = Field(default_factory=list)


class TerminalClosing(BaseModel):
    sign_off: str
    command_line: str


class BeyondExperienceBackground(BaseModel):
    """Section backdrop from `beyond_section_config` (`config_key=experience_background_image`)."""

    image_url: str | None = None
    image_alt: str = ""


class BeyondResponse(BaseModel):
    philosophy: list[PhilosophyItem]
    interests: list[InterestItem]
    inspiration: list[InspirationItem]
    contact: BeyondContactInfo
    social_links: list[SocialLinkItem]
    personal_resources: list[PersonalResourceItem]
    terminal_closing: TerminalClosing
    experience_background: BeyondExperienceBackground | None = None
    contact_section_intro: str | None = None