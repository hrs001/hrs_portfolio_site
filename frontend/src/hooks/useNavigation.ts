import { useQuery } from "@tanstack/react-query";
import { fetchNavigation } from "@/services/cmsPortfolioApi";
import { queryKeys } from "@/hooks/queryKeys";

export function useNavigation() {
  return useQuery({
    queryKey: queryKeys.navigation,
    queryFn: fetchNavigation,
    staleTime: 60_000,
  });
}

export function navigationHasSection(
  navigation: { sections: Array<{ id: string }> } | undefined,
  sectionId: string,
): boolean {
  return navigation?.sections.some((section) => section.id === sectionId) ?? false;
}