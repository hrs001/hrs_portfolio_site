import type { BeyondContent } from "@/types/beyond";
import { apiRequest } from "@/services/apiClient";

export function fetchBeyondContent(): Promise<BeyondContent> {
  return apiRequest<BeyondContent>("/beyond");
}