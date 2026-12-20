import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { profileConnectionsFixture } from "@/fixtures/profileConnections.fixture";
import { fetchProfileConnections } from "@/services/profileApi";
import type { ProfileConnectionsContent } from "@/types/profile";

export function useProfileConnections() {
  return useQuery({
    queryKey: ["profile", "connections"],
    queryFn: fetchProfileConnections,
    placeholderData: profileConnectionsFixture satisfies ProfileConnectionsContent,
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
  if (query.isError) {
    return profileConnectionsFixture;
  }
  return query.data ?? profileConnectionsFixture;
}