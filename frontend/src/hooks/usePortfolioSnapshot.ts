import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/queryKeys";
import { fetchPortfolioSnapshot } from "@/services/snapshotApi";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";

export const PORTFOLIO_SNAPSHOT_STALE_TIME_MS = 5 * 60_000;

export type UsePortfolioSnapshotOptions<TData = PublicPortfolioSnapshotApi> = {
  enabled?: boolean;
  select?: (snapshot: PublicPortfolioSnapshotApi) => TData;
};

/**
 * Shared TanStack Query subscriber for Process A's consolidated JSON snapshot.
 * All public portfolio sections select their slices from this single cached query,
 * eliminating the 9-request, 3-wave API waterfall.
 */
export function usePortfolioSnapshot<TData = PublicPortfolioSnapshotApi>(
  options: UsePortfolioSnapshotOptions<TData> = {},
): UseQueryResult<TData, Error> {
  const { enabled = true, select } = options;
  return useQuery<PublicPortfolioSnapshotApi, Error, TData>({
    queryKey: queryKeys.portfolioSnapshot,
    queryFn: fetchPortfolioSnapshot,
    enabled,
    staleTime: PORTFOLIO_SNAPSHOT_STALE_TIME_MS,
    select,
  });
}
