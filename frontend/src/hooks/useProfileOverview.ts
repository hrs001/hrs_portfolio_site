import { useQuery } from "@tanstack/react-query";
import { fetchProfileOverview } from "@/services/cmsPortfolioApi";
import { queryKeys } from "@/hooks/queryKeys";
import { mapProfileOverviewFromApi } from "@/utils/cmsMappers";

export function useProfileOverview(enabled = true) {
  return useQuery({
    queryKey: queryKeys.profileOverview,
    queryFn: async () => mapProfileOverviewFromApi(await fetchProfileOverview()),
    enabled,
    staleTime: 60_000,
  });
}