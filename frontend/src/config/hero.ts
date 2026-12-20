import type { HeroImageConfig } from "@/types/hero";

/**
 * Background photograph for the Landing / Hero.
 *
 * Add your portrait to `public/images/hero.webp` (or .jpg) and set:
 *   VITE_HERO_IMAGE_SRC=/images/hero.webp
 *
 * No photograph is committed in the repository yet — `src` is null until configured.
 */
export function getHeroImageConfig(): HeroImageConfig {
  const raw = import.meta.env.VITE_HERO_IMAGE_SRC;
  const src =
    typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
  const altRaw = import.meta.env.VITE_HERO_IMAGE_ALT;
  const alt =
    typeof altRaw === "string" && altRaw.trim().length > 0
      ? altRaw.trim()
      : "Harsh Srivastava in an environmental portrait";

  return { src, alt };
}

/** Contact destination for “Get in Touch” — e.g. mailto: or /#profile. Empty until configured. */
export function getContactHref(): string | null {
  const raw = import.meta.env.VITE_CONTACT_HREF;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** In-page scroll target for Featured Work & Impact (section implemented in Phase 5). */
export const FEATURED_WORK_SECTION_ID = "work";