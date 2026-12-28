import { useCallback } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";
import { mapProfileOverviewFromApi } from "@/utils/cmsMappers";

const selectProfileOverview = (snapshot: PublicPortfolioSnapshotApi) =>
  snapshot.content.profile_overview
    ? mapProfileOverviewFromApi(snapshot.content.profile_overview)
    : undefined;

export function useProfileOverview(enabled = true) {
  const select = useCallback(selectProfileOverview, []);
  return usePortfolioSnapshot({ enabled, select });
}
