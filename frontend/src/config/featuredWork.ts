import { featuredWorkContentFixture } from "@/fixtures/featuredWork.fixture";
import type { FeaturedWorkContent } from "@/types/work";

export { FEATURED_WORK_SECTION_ID } from "@/config/hero";

/** Non-project Featured Work copy — project cards load from `GET /api/v1/projects?featured=true`. */
export function buildFeaturedWorkContent(): FeaturedWorkContent {
  return featuredWorkContentFixture;
}