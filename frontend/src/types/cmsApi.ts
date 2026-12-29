/** Raw CMS API payloads (snake_case) — align with backend `schemas/cms_content.py`. */

export type NavigationSectionApi = {
  id: string;
  label: string;
  anchor: string;
};

export type NavigationRouteApi = {
  id: string;
  label: string;
  path: string;
};

export type NavigationContentApi = {
  brand_name: string;
  sections: NavigationSectionApi[];
  routes: NavigationRouteApi[];
};

export type HeroBackgroundImageApi = {
  url: string | null;
  alt: string;
  object_position: string | null;
};

export type HeroContentApi = {
  name: string;
  tagline: string;
  introduction: string;
  explore_cta_label: string;
  contact_cta_label: string;
  background_image: HeroBackgroundImageApi;
};

export type ProfileActivityItemApi = {
  id: string;
  title: string;
  detail: string | null;
};

export type ProfileOverviewContentApi = {
  identity: {
    name: string;
    tagline: string;
    location: string;
    specialisations: string[];
  };
  introduction: {
    headline: string;
    introduction: string;
    profile_content: string;
  };
  activity: {
    currently_working_on: ProfileActivityItemApi[];
    upcoming_projects: ProfileActivityItemApi[];
  };
  image: {
    src: string | null;
    alt: string;
    object_position: string | null;
  };
  logo: {
    src: string | null;
    alt: string;
  };
};

export type FeaturedWorkContentApi = {
  intro: { title: string; introduction: string };
  achievements: Array<{
    id: string;
    competition_name: string;
    rank: string | null;
    description: string | null;
    sort_order: number;
  }>;
  positions: Array<{
    id: string;
    role_title: string;
    organization: string;
    start_date: string;
    end_date: string | null;
    is_present: boolean;
    responsibilities: string[];
    outcomes: string | null;
    sort_order: number;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    issue_date: string | null;
    expiry_date: string | null;
    verification_url: string | null;
    sort_order: number;
  }>;
};

export type JourneyAchievementApi = {
  id: string;
  text: string;
  highlight: string | null;
};

export type JourneyExperienceProjectApi = {
  project_id: string;
  responsibilities: string[];
  achievements: JourneyAchievementApi[];
};

export type JourneyExperienceApi = {
  id: string;
  organization: string;
  role: string;
  start_date: string;
  end_date: string | null;
  is_present: boolean;
  company_introduction: string | null;
  projects: JourneyExperienceProjectApi[];
  responsibilities: string[];
  achievements: JourneyAchievementApi[];
  associated_project_ids: string[];
  sort_order: number;
};

export type JourneyEducationApi = {
  id: string;
  institution: string;
  degree: string;
  start_date: string;
  end_date: string | null;
  is_present: boolean;
  cgpa: string | null;
  coursework: string[];
  additional_details: string | null;
  sort_order: number;
};

export type JourneyContentApi = {
  professional_intro: { title: string; introduction: string };
  academic_intro: { title: string; introduction: string };
  technical_intro: { title: string; introduction: string };
  experience: JourneyExperienceApi[];
  education: JourneyEducationApi[];
  skill_categories?: Array<{ id: string; title: string; sort_order: number }>;
  skills: Array<{ id: string; name: string; category_id?: string; sort_order: number }>;
};