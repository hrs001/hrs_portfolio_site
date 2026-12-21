import { useQuery } from "@tanstack/react-query";
import { fetchBeyondContent } from "@/services/beyondApi";
import type { BeyondContent } from "@/types/beyond";
import { queryKeys } from "@/hooks/queryKeys";

export function useBeyondContent() {
  return useQuery({
    queryKey: queryKeys.beyond,
    queryFn: fetchBeyondContent,
    staleTime: 60_000,
  });
}

export function beyondFromQuery(data: BeyondContent | undefined): BeyondContent | null {
  return data ?? null;
}