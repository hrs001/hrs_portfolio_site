import { journeyContentFixture } from "@/fixtures/journeyContent.fixture";
import type { JourneyContent } from "@/types/journey";

export const JOURNEY_SECTION_ID = "journey";

/** Development assembly — later replace with API hook + mapper. */
export function buildJourneyContent(): JourneyContent {
  return journeyContentFixture;
}