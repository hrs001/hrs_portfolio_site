"""Phase 8 CMS cache payload shapes (approved API contracts; routes not wired in 8.3.4)."""

from typing import Literal

from pydantic import BaseModel, Field

from schemas.beyond import BeyondResponse
from schemas.profile import ProfileComponents
from schemas.projects import ProjectRecord


class NavigationSectionItem(BaseModel):
    id: str
    label: str
    anchor: str


class NavigationRouteItem(BaseModel):
    id: str
    label: str
    path: str


class NavigationContent(BaseModel):
    brand_name: str
    sections: list[NavigationSectionItem] = Field(default_factory=list)
    routes: list[NavigationRouteItem] = Field(default_factory=list)


class HeroBackgroundImage(BaseModel):
    url: str | None = None
    alt: str = ""
    object_position: str | None = None


class HeroContent(BaseModel):
    name: str
    tagline: str
    introduction: str
    explore_cta_label: str
    contact_cta_label: str
    background_image: HeroBackgroundImage


class ProfileActivityItem(BaseModel):
    id: str
    title: str
    detail: str | None = None


class ProfileIdentity(BaseModel):
    name: str = ""
    tagline: str = ""
    location: str = ""
    specialisations: list[str] = Field(default_factory=list)


class ProfileIntroduction(BaseModel):
    headline: str = ""
    introduction: str = ""
    profile_content: str = ""


class ProfileActivityPanels(BaseModel):
    currently_working_on: list[ProfileActivityItem] = Field(default_factory=list)
    upcoming_projects: list[ProfileActivityItem] = Field(default_factory=list)


class ProfileImageBlock(BaseModel):
    src: str | None = None
    alt: str = ""
    object_position: str | None = None


class ProfileLogoBlock(BaseModel):
    src: str | None = None
    alt: str = ""


class ProfileOverviewContent(BaseModel):
    identity: ProfileIdentity
    introduction: ProfileIntroduction
    activity: ProfileActivityPanels
    image: ProfileImageBlock
    logo: ProfileLogoBlock


class FeaturedWorkIntro(BaseModel):
    title: str
    introduction: str


class FeaturedAchievementItem(BaseModel):
    id: str
    competition_name: str
    rank: str | None = None
    description: str | None = None
    sort_order: int = 0


class FeaturedPositionItem(BaseModel):
    id: str
    role_title: str
    organization: str
    start_date: str
    end_date: str | None = None
    is_present: bool = False
    responsibilities: list[str] = Field(default_factory=list)
    outcomes: str | None = None
    sort_order: int = 0


class FeaturedCertificationItem(BaseModel):
    id: str
    name: str
    issuer: str
    issue_date: str | None = None
    expiry_date: str | None = None
    verification_url: str | None = None
    sort_order: int = 0


class FeaturedWorkContent(BaseModel):
    intro: FeaturedWorkIntro
    achievements: list[FeaturedAchievementItem] = Field(default_factory=list)
    positions: list[FeaturedPositionItem] = Field(default_factory=list)
    certifications: list[FeaturedCertificationItem] = Field(default_factory=list)


class JourneyIntroBlock(BaseModel):
    title: str
    introduction: str


class JourneyAchievementItem(BaseModel):
    id: str
    text: str
    highlight: str | None = None


class JourneyExperienceProject(BaseModel):
    project_id: str
    responsibilities: list[str] = Field(default_factory=list)
    achievements: list[JourneyAchievementItem] = Field(default_factory=list)


class JourneyExperienceItem(BaseModel):
    id: str
    organization: str
    role: str
    start_date: str
    end_date: str | None = None
    is_present: bool = False
    company_introduction: str | None = None
    projects: list[JourneyExperienceProject] = Field(default_factory=list)
    responsibilities: list[str] = Field(default_factory=list)
    achievements: list[JourneyAchievementItem] = Field(default_factory=list)
    associated_project_ids: list[str] = Field(default_factory=list)
    sort_order: int = 0


class JourneyEducationItem(BaseModel):
    id: str
    institution: str
    degree: str
    start_date: str
    end_date: str | None = None
    is_present: bool = False
    cgpa: str | None = None
    coursework: list[str] = Field(default_factory=list)
    additional_details: str | None = None
    sort_order: int = 0


class JourneySkillCategoryItem(BaseModel):
    id: str
    title: str
    sort_order: int = 0


class JourneySkillItem(BaseModel):
    id: str
    name: str
    category_id: str
    sort_order: int = 0


class JourneyContent(BaseModel):
    professional_intro: JourneyIntroBlock
    academic_intro: JourneyIntroBlock
    technical_intro: JourneyIntroBlock
    experience: list[JourneyExperienceItem] = Field(default_factory=list)
    education: list[JourneyEducationItem] = Field(default_factory=list)
    skill_categories: list[JourneySkillCategoryItem] = Field(default_factory=list)
    skills: list[JourneySkillItem] = Field(default_factory=list)


class BeyondSectionConfigItem(BaseModel):
    config_key: str
    image_url: str
    image_alt: str
    sort_order: int = 0


class SectionVisibility(BaseModel):
    hero: bool = False
    profile: bool = False
    journey: bool = False
    work: bool = False
    beyond: bool = False
    contact: bool = False


class CmsContentSnapshot(BaseModel):
    """Validated CMS domain snapshot for future cache swap (not served by APIs in 8.3.4)."""

    section_visibility: SectionVisibility
    navigation: NavigationContent
    hero: HeroContent | None = None
    profile_overview: ProfileOverviewContent | None = None
    profile_components: ProfileComponents = Field(default_factory=ProfileComponents)
    featured_work: FeaturedWorkContent | None = None
    projects: list[ProjectRecord] = Field(default_factory=list)
    journey: JourneyContent | None = None
    beyond: BeyondResponse | None = None
    beyond_section_config: list[BeyondSectionConfigItem] = Field(default_factory=list)