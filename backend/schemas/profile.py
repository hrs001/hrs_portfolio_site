from pydantic import BaseModel, Field


class ProfileSocialLinkItem(BaseModel):
    id: str
    platform: str
    label: str
    url: str
    icon: str | None = None
    sort_order: int = 0


class ProfileResumeComponent(BaseModel):
    label: str = "Download Resume"
    file_url: str


class ProfileSocialLinksComponent(BaseModel):
    items: list[ProfileSocialLinkItem] = Field(default_factory=list)


class ProfileAvailabilityComponent(BaseModel):
    status: str
    detail: str | None = None


class ProfileContactCtaComponent(BaseModel):
    label: str = "Contact"
    href: str


class ProfileComponents(BaseModel):
    """Level-2 profile blocks (Sheets: profile_components + child tabs)."""

    resume: ProfileResumeComponent | None = None
    social_links: ProfileSocialLinksComponent | None = None
    availability: ProfileAvailabilityComponent | None = None
    contact_cta: ProfileContactCtaComponent | None = None


class ProfileResponse(BaseModel):
    components: ProfileComponents = Field(default_factory=ProfileComponents)