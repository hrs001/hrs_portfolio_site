/** Hero copy — will be supplied by GET /api/v1/hero (Google Sheets) in a later phase. */
export type HeroContent = {
  name: string;
  tagline: string;
  introduction: string;
  exploreCtaLabel: string;
  contactCtaLabel: string;
};

export type HeroImageConfig = {
  /** Public URL or absolute path; null when photograph is not yet added to the project. */
  src: string | null;
  alt: string;
};