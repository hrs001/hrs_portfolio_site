import { useCallback } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";
import { mapHeroFromApi } from "@/utils/cmsMappers";

const selectHero = (snapshot: PublicPortfolioSnapshotApi) =>
  snapshot.content.hero ? mapHeroFromApi(snapshot.content.hero) : undefined;

export function useHeroContent(enabled = true) {
  const select = useCallback(selectHero, []);
  return usePortfolioSnapshot({ enabled, select });
}
