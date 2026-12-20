import {
  profileActivityFixture,
  profileIdentityFixture,
  profileIntroductionFixture,
} from "@/fixtures/profileContent.fixture";
import type { ProfileImageConfig, ProfileLogoConfig, ProfileOverviewData } from "@/types/profile";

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

export const PROFILE_SECTION_ID = "profile";

/** Development assembly — later replace with API hook + mapper. */
export function buildProfileOverviewData(): ProfileOverviewData {
  return {
    identity: profileIdentityFixture,
    introduction: profileIntroductionFixture,
    activity: profileActivityFixture,
    image: getProfileImageConfig(),
    logo: getProfileLogoConfig(),
  };
}