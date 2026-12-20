import { ExternalLink } from "lucide-react";
import { SocialBrandIcon } from "@/sections/portfolio/profile/SocialBrandIcon";
import type { SocialPlatform } from "@/types/profile";

function knownPlatform(platform: string): SocialPlatform | null {
  const normalized = platform.toLowerCase();
  if (
    normalized === "linkedin" ||
    normalized === "github" ||
    normalized === "kaggle" ||
    normalized === "huggingface"
  ) {
    return normalized;
  }
  return null;
}

type ProfileLinkIconProps = {
  platform: string;
  size?: number;
};

export function ProfileLinkIcon({ platform, size = 20 }: ProfileLinkIconProps) {
  const brand = knownPlatform(platform);
  if (brand) {
    return <SocialBrandIcon platform={brand} size={size} />;
  }
  return <ExternalLink size={size} aria-hidden strokeWidth={2} />;
}