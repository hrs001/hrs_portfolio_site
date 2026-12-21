import { useQuery } from "@tanstack/react-query";
import { fetchJourney } from "@/services/cmsPortfolioApi";
import { queryKeys } from "@/hooks/queryKeys";
import { mapJourneyFromApi } from "@/utils/cmsMappers";

export function useJourneyContent(enabled = true) {
  return useQuery({
    queryKey: queryKeys.journey,
    queryFn: async () => mapJourneyFromApi(await fetchJourney()),
    enabled,
    staleTime: 60_000,
  });
}