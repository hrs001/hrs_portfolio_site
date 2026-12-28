import { useCallback } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";
import { mapJourneyFromApi } from "@/utils/cmsMappers";

const selectJourney = (snapshot: PublicPortfolioSnapshotApi) =>
  snapshot.content.journey
    ? mapJourneyFromApi(snapshot.content.journey)
    : undefined;

export function useJourneyContent(enabled = true) {
  const select = useCallback(selectJourney, []);
  return usePortfolioSnapshot({ enabled, select });
}
