export const BEYOND_SECTION_ID = "beyond";

/**
 * Personal photograph for Beyond Area A (Philosophy, Reading, Interests).
 * Override with `VITE_BEYOND_EXPERIENCE_IMAGE_SRC` (path under `public/`, e.g. `/images/photo.jpg`).
 */
export const BEYOND_EXPERIENCE_IMAGE_DEFAULT =
  "/images/PXL_20260228_084017159.PORTRAIT.jpg";

export function getBeyondExperienceBackgroundImage(): string {
  const raw = import.meta.env.VITE_BEYOND_EXPERIENCE_IMAGE_SRC;
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim();
  }
  return BEYOND_EXPERIENCE_IMAGE_DEFAULT;
}