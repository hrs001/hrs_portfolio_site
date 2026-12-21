import { useQuery } from "@tanstack/react-query";
import { fetchHero } from "@/services/cmsPortfolioApi";
import { queryKeys } from "@/hooks/queryKeys";
import { mapHeroFromApi } from "@/utils/cmsMappers";

export function useHeroContent(enabled = true) {
  return useQuery({
    queryKey: queryKeys.hero,
    queryFn: async () => mapHeroFromApi(await fetchHero()),
    enabled,
    staleTime: 60_000,
  });
}