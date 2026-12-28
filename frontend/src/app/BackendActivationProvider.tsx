import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BackendActivationContext,
  type BackendActivationStatus,
} from "@/app/BackendActivationContext";
import { queryKeys } from "@/hooks/queryKeys";
import {
  activateBackendAndSyncCms,
  fetchImmutableSnapshotByUrl,
  fetchPortfolioSnapshot,
} from "@/services/snapshotApi";
import type {
  CmsActivateResponseApi,
  PublicPortfolioSnapshotApi,
} from "@/types/publicSnapshot";

let inflightActivationPromise: Promise<CmsActivateResponseApi> | null = null;

/**
 * Process B: Automatically wakes the Render backend in the background on every
 * portfolio visit without blocking Process A's immediate CDN rendering.
 * If the backend publishes or reports a newer snapshot version, updates the
 * TanStack Query cache seamlessly in place without a page reload.
 */
export function BackendActivationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<BackendActivationStatus>("activating");

  useEffect(() => {
    let cancelled = false;

    const runActivation = async () => {
      const existingSnapshot =
        queryClient.getQueryData<PublicPortfolioSnapshotApi>(
          queryKeys.portfolioSnapshot,
        );
      const knownVersion = existingSnapshot?.version ?? null;

      try {
        if (!inflightActivationPromise) {
          inflightActivationPromise = activateBackendAndSyncCms(knownVersion);
        }
        const result = await inflightActivationPromise;

        if (!cancelled) {
          setStatus(result.backend_ready ? "ready" : "unavailable");
        }

        if (!result.version) {
          return;
        }

        let activeSnapshot =
          queryClient.getQueryData<PublicPortfolioSnapshotApi>(
            queryKeys.portfolioSnapshot,
          );
        const queryState = queryClient.getQueryState(
          queryKeys.portfolioSnapshot,
        );
        if (!activeSnapshot && queryState?.fetchStatus === "fetching") {
          activeSnapshot = await queryClient
            .ensureQueryData({
              queryKey: queryKeys.portfolioSnapshot,
              queryFn: fetchPortfolioSnapshot,
            })
            .catch(() => undefined);
        }

        const versionChanged =
          result.content_changed ||
          (activeSnapshot !== undefined &&
            activeSnapshot.version !== result.version);

        if (!versionChanged) {
          return;
        }

        if (result.snapshot_url) {
          const updatedSnapshot = await fetchImmutableSnapshotByUrl(
            result.snapshot_url,
          );
          queryClient.setQueryData(
            queryKeys.portfolioSnapshot,
            updatedSnapshot,
          );
        } else if (activeSnapshot !== undefined) {
          await queryClient.invalidateQueries({
            queryKey: queryKeys.portfolioSnapshot,
          });
        }
      } catch {
        if (!cancelled) {
          setStatus("unavailable");
        }
      } finally {
        inflightActivationPromise = null;
      }
    };

    void runActivation();

    return () => {
      cancelled = true;
    };
  }, [queryClient]);

  return (
    <BackendActivationContext.Provider value={status}>
      {children}
    </BackendActivationContext.Provider>
  );
}
