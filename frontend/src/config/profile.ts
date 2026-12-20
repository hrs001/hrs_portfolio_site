import { getContactHref } from "@/config/hero";
import {
  profileActivityFixture,
  profileAvailabilityFixture,
  profileIdentityFixture,
  profileIntroductionFixture,
} from "@/fixtures/profileContent.fixture";
import type {
  ProfileConnectionsConfig,
  ProfileImageConfig,
  ProfileLogoConfig,
  ProfileOverviewData,
} from "@/types/profile";

function readEnv(key: keyof ImportMetaEnv): string | null {
  const raw = import.meta.env[key];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getProfileImageConfig(): ProfileImageConfig {
  const pos = readEnv("VITE_PROFILE_IMAGE_OBJECT_POSITION");
  return {
    src: readEnv("VITE_PROFILE_IMAGE_SRC"),
    alt: readEnv("VITE_PROFILE_IMAGE_ALT") ?? "Profile photograph",
    objectPosition: pos ?? "50% 15%",
  };
}

export function getProfileLogoConfig(): ProfileLogoConfig {
  return {
    src: readEnv("VITE_PROFILE_LOGO_SRC"),
    alt: readEnv("VITE_PROFILE_LOGO_ALT") ?? "Personal logo",
  };
}

export function getProfileConnectionsConfig(): ProfileConnectionsConfig {
  return {
    resumeUrl: readEnv("VITE_RESUME_URL"),
    linkedinUrl: readEnv("VITE_LINKEDIN_URL"),
    githubUrl: readEnv("VITE_GITHUB_URL"),
    kaggleUrl: readEnv("VITE_KAGGLE_URL"),
    huggingfaceUrl: readEnv("VITE_HUGGINGFACE_URL"),
    contactHref: readEnv("VITE_PROFILE_CONTACT_HREF") ?? getContactHref(),
    contactLabel: readEnv("VITE_PROFILE_CONTACT_LABEL") ?? "Contact",
  };
}

export const PROFILE_SECTION_ID = "profile";

/** Development assembly — later replace with API hook + mapper. */
export function buildProfileOverviewData(): ProfileOverviewData {
  return {
    identity: profileIdentityFixture,
    introduction: profileIntroductionFixture,
    activity: profileActivityFixture,
    connections: getProfileConnectionsConfig(),
    image: getProfileImageConfig(),
    logo: getProfileLogoConfig(),
    availability: profileAvailabilityFixture,
  };
}