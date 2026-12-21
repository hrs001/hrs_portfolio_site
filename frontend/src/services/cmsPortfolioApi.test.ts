import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/services/apiClient", () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from "@/services/apiClient";
import { fetchHero, fetchNavigation } from "@/services/cmsPortfolioApi";

describe("cmsPortfolioApi", () => {
  beforeEach(() => {
    vi.mocked(apiRequest).mockReset();
  });

  it("uses paths relative to VITE_API_BASE_URL (no duplicate /api/v1)", () => {
    vi.mocked(apiRequest).mockResolvedValue({});
    void fetchNavigation();
    expect(apiRequest).toHaveBeenCalledWith("/navigation");
    void fetchHero();
    expect(apiRequest).toHaveBeenCalledWith("/hero");
  });
});