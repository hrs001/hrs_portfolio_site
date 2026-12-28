import { useCallback } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { BeyondContent } from "@/types/beyond";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";

const selectBeyond = (
  snapshot: PublicPortfolioSnapshotApi,
): BeyondContent | null => snapshot.content.beyond;

export function useBeyondContent() {
  const select = useCallback(selectBeyond, []);
  return usePortfolioSnapshot({ select });
}

export function beyondFromQuery(
  data: BeyondContent | null | undefined,
): BeyondContent | null {
  return data ?? null;
}
