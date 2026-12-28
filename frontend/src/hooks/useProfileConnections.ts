import { useCallback } from "react";
import { type UseQueryResult } from "@tanstack/react-query";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import { mapProfileConnections } from "@/services/profileApi";
import type { ProfileConnectionsContent } from "@/types/profile";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";

const EMPTY_CONNECTIONS: ProfileConnectionsContent = {
  resume: null,
  socialLinks: [],
  contactCta: null,
  availability: null,
};

const selectProfileConnections = (
  snapshot: PublicPortfolioSnapshotApi,
): ProfileConnectionsContent =>
  snapshot.content.profile
    ? mapProfileConnections(snapshot.content.profile)
    : EMPTY_CONNECTIONS;

export function useProfileConnections() {
  const select = useCallback(selectProfileConnections, []);
  return usePortfolioSnapshot({ select });
}

type ConnectionsQuery = Pick<
  UseQueryResult<ProfileConnectionsContent, Error>,
  "data" | "isError" | "isSuccess"
>;

export function resolveProfileConnections(
  query: ConnectionsQuery,
): ProfileConnectionsContent {
  if (query.isSuccess && query.data) {
    return query.data;
  }
  return EMPTY_CONNECTIONS;
}
