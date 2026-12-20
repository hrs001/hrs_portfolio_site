import { useQuery } from "@tanstack/react-query";
import { beyondContentFixture } from "@/fixtures/beyondContent.fixture";
import { fetchBeyondContent } from "@/services/beyondApi";
import type { BeyondContent } from "@/types/beyond";

export function useBeyondContent() {
  return useQuery({
    queryKey: ["beyond"],
    queryFn: fetchBeyondContent,
    placeholderData: beyondContentFixture satisfies BeyondContent,
    staleTime: 60_000,
  });
}