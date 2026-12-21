import { useQuery } from "@tanstack/react-query";
import { fetchFeaturedWork } from "@/services/cmsPortfolioApi";
import { queryKeys } from "@/hooks/queryKeys";
import { mapFeaturedWorkFromApi } from "@/utils/cmsMappers";

export function useFeaturedWorkContent(enabled = true) {
  return useQuery({
    queryKey: queryKeys.featuredWork,
    queryFn: async () => mapFeaturedWorkFromApi(await fetchFeaturedWork()),
    enabled,
    staleTime: 60_000,
  });
}