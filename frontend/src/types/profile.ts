/** Profile Overview content — future source: GET /api/v1/profile (Google Sheets). */

export type ProfileImageConfig = {
  src: string | null;
  alt: string;
  /** CSS object-position, e.g. "50% 20%" */
  objectPosition: string;
};

export type ProfileLogoConfig = {
  src: string | null;
  alt: string;
};

export type ProfileIdentityContent = {
  name: string;
  tagline: string;
  location: string;
  specialisations: string[];
};

export type ProfileIntroductionContent = {
  headline: string;
  introduction: string;
  professionalSummary: string;
  aboutMe: string;
};

export type ProfileActivityItem = {
  id: string;
  title: string;
  detail?: string;
};

export type ProfileActivityContent = {
  currentlyWorkingOn: ProfileActivityItem[];
  ongoingProjects: ProfileActivityItem[];
  upcomingProjects: ProfileActivityItem[];
};

export type SocialPlatform =
  | "linkedin"
  | "github"
  | "kaggle"
  | "huggingface"
  | "linktree"
  | "substack"
  | "medium"
  | "pinterest"
  | "x"
  | "twitter";

export type ProfileSocialLink = {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon: string | null;
  sort_order: number;
};

export type ProfileConnectionsContent = {
  resume: { label: string; fileUrl: string } | null;
  socialLinks: ProfileSocialLink[];
  contactCta: { label: string; href: string } | null;
  availability: ProfileAvailabilityContent | null;
};

/** Matches planned profile `components.availability` — single source for Profile + Contact. */
export type ProfileAvailabilityContent = {
  status: string;
  detail: string | null;
};

export type ProfileOverviewData = {
  identity: ProfileIdentityContent;
  introduction: ProfileIntroductionContent;
  activity: ProfileActivityContent;
  image: ProfileImageConfig;
  logo: ProfileLogoConfig;
};