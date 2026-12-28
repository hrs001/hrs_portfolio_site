import { ExternalLink } from "lucide-react";
import { SocialBrandIcon } from "@/sections/portfolio/profile/SocialBrandIcon";
import type { SocialPlatform } from "@/types/profile";

const KNOWN_PLATFORMS = new Set<SocialPlatform>([
  "linkedin",
  "github",
  "kaggle",
  "huggingface",
  "linktree",
  "substack",
  "medium",
  "pinterest",
  "x",
  "twitter",
]);

function knownPlatform(platform: string): SocialPlatform | null {
  const normalized = platform.trim().toLowerCase() as SocialPlatform;
  return KNOWN_PLATFORMS.has(normalized) ? normalized : null;
}

type ProfileLinkIconProps = {
  platform: string;
  size?: number;
};

export function ProfileLinkIcon({ platform, size = 18 }: ProfileLinkIconProps) {
  const brand = knownPlatform(platform);
  if (brand) {
    return <SocialBrandIcon platform={brand} size={size} />;
  }
  return <ExternalLink size={size} aria-hidden strokeWidth={2} />;
}
