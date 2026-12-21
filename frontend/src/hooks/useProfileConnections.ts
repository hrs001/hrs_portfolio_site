import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { fetchProfileConnections } from "@/services/profileApi";
import type { ProfileConnectionsContent } from "@/types/profile";
import { queryKeys } from "@/hooks/queryKeys";

const EMPTY_CONNECTIONS: ProfileConnectionsContent = {
  resume: null,
  socialLinks: [],
  contactCta: null,
  availability: null,
};

export function useProfileConnections() {
  return useQuery({
    queryKey: queryKeys.profileConnections,
    queryFn: fetchProfileConnections,
    staleTime: 60_000,
  });
}

type ConnectionsQuery = Pick<
  UseQueryResult<ProfileConnectionsContent, Error>,
  "data" | "isError" | "isSuccess"
>;

export function resolveProfileConnections(query: ConnectionsQuery): ProfileConnectionsContent {
  if (query.isSuccess && query.data) {
    return query.data;
  }
  return EMPTY_CONNECTIONS;
}