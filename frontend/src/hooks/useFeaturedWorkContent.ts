import { useCallback } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";
import { mapFeaturedWorkFromApi } from "@/utils/cmsMappers";

const selectFeaturedWork = (snapshot: PublicPortfolioSnapshotApi) =>
  snapshot.content.featured_work
    ? mapFeaturedWorkFromApi(snapshot.content.featured_work)
    : undefined;

export function useFeaturedWorkContent(enabled = true) {
  const select = useCallback(selectFeaturedWork, []);
  return usePortfolioSnapshot({ enabled, select });
}
