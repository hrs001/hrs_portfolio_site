import type { BeyondExperienceBackground } from "@/types/beyond";

export type ResolvedBeyondExperienceBackground = {
  url: string | null;
  alt: string;
};

export function resolveBeyondExperienceBackground(
  experienceBackground: BeyondExperienceBackground | null | undefined,
): ResolvedBeyondExperienceBackground {
  const url = experienceBackground?.image_url?.trim() || null;
  const alt = experienceBackground?.image_alt?.trim() ?? "";
  return { url, alt };
}