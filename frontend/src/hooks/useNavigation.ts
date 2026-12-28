import { useCallback } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { NavigationContentApi } from "@/types/cmsApi";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";

const selectNavigation = (
  snapshot: PublicPortfolioSnapshotApi,
): NavigationContentApi => snapshot.content.navigation;

export function useNavigation() {
  const select = useCallback(selectNavigation, []);
  return usePortfolioSnapshot({ select });
}

export function navigationHasSection(
  navigation: { sections: Array<{ id: string }> } | undefined,
  sectionId: string,
): boolean {
  return (
    navigation?.sections.some((section) => section.id === sectionId) ?? false
  );
}
