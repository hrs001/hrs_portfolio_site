import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", () => ({
  getApiBaseUrl: vi.fn(() => "http://localhost:8000/api/v1"),
  getSnapshotManifestUrl: vi.fn(),
}));

vi.mock("@/services/apiClient", async () => {
  const actual = await vi.importActual<typeof import("@/services/apiClient")>(
    "@/services/apiClient",
  );
  return {
    ...actual,
    apiRequest: vi.fn(),
  };
});

import { getSnapshotManifestUrl } from "@/config/env";
import { ApiError, apiRequest } from "@/services/apiClient";
import { submitContactMessage } from "@/services/contactApi";
import {
  activateBackendAndSyncCms,
  fetchPortfolioSnapshot,
} from "@/services/snapshotApi";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";

const sampleSnapshot: PublicPortfolioSnapshotApi = {
  schema_version: 1,
  version: "v1-abcdef123456",
  content_hash: "abcdef123456".repeat(5) + "abcd",
  content: {
    navigation: {
      brand_name: "Harsh Srivastava",
      sections: [{ id: "work", label: "Work", anchor: "work" }],
      routes: [{ id: "projects", label: "Projects", path: "/projects" }],
    },
    hero: null,
    profile_overview: null,
    profile: null,
    journey: null,
    featured_work: null,
    beyond: null,
    projects: [],
    featured_projects: [],
  },
};

describe("Centralized JSON Snapshot (Process A) & Backend Activation (Process B)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(apiRequest).mockReset();
    vi.mocked(getSnapshotManifestUrl).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.fetch = originalFetch;
  });

  it("Process A loads latest.json -> immutable snapshot from Vercel Blob CDN without calling Render API", async () => {
    const manifestUrl =
      "https://store1.public.blob.vercel-storage.com/cms/latest.json";
    const immutableUrl =
      "https://store1.public.blob.vercel-storage.com/cms/snapshots/portfolio-abcdef123456.json";

    vi.mocked(getSnapshotManifestUrl).mockReturnValue(manifestUrl);

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === manifestUrl) {
        return new Response(
          JSON.stringify({
            schema_version: 1,
            version: sampleSnapshot.version,
            content_hash: sampleSnapshot.content_hash,
            snapshot_url: immutableUrl,
            published_at: "2026-12-29T00:00:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === immutableUrl) {
        return new Response(JSON.stringify(sampleSnapshot), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("Not Found", { status: 404 });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const result = await fetchPortfolioSnapshot();
    expect(result.version).toBe("v1-abcdef123456");
    expect(result.content.navigation.brand_name).toBe("Harsh Srivastava");
    // Render backend API was NEVER waited on or called for Process A!
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it("falls back gracefully to GET /api/v1/snapshot when Blob CDN is unavailable", async () => {
    vi.mocked(getSnapshotManifestUrl).mockReturnValue(
      "https://store1.public.blob.vercel-storage.com/cms/latest.json",
    );
    globalThis.fetch = vi.fn(async () =>
      new Response("Blob outage", { status: 503 }),
    ) as typeof fetch;
    vi.mocked(apiRequest).mockResolvedValue(sampleSnapshot);

    const result = await fetchPortfolioSnapshot();
    expect(result.version).toBe("v1-abcdef123456");
    expect(apiRequest).toHaveBeenCalledWith("/snapshot");
  });

  it("Process B retries transient 503 cold-start gateway response until Render wakes", async () => {
    vi.mocked(apiRequest)
      .mockRejectedValueOnce(new ApiError("Service Unavailable", 503, null))
      .mockResolvedValueOnce({
        backend_ready: true,
        cms_checked: true,
        sync_status: "unchanged",
        content_changed: false,
        version: sampleSnapshot.version,
        content_hash: sampleSnapshot.content_hash,
        snapshot_url: null,
        cooldown_remaining_seconds: 0,
      });

    const promise = activateBackendAndSyncCms("v1-abcdef123456");
    await vi.advanceTimersByTimeAsync(3_100);
    const response = await promise;

    expect(response.backend_ready).toBe(true);
    expect(apiRequest).toHaveBeenCalledTimes(2);
  });

  it("Contact form retries transient cold-start error with identical X-Idempotency-Key and does not retry 429", async () => {
    const onRetry = vi.fn();
    vi.mocked(apiRequest)
      .mockRejectedValueOnce(new ApiError("Bad Gateway waking container", 502, null))
      .mockResolvedValueOnce({
        stored: true,
        notification_sent: true,
        message: "Thank you. Your message has been received.",
      });

    const submitPromise = submitContactMessage(
      {
        name: "Ada",
        email: "ada@example.com",
        message: "Hello while Render wakes!",
      },
      {
        idempotencyKey: "fixed-idem-key-42",
        onColdStartRetry: onRetry,
      },
    );

    await vi.advanceTimersByTimeAsync(2_600);
    const res = await submitPromise;

    expect(res.stored).toBe(true);
    expect(onRetry).toHaveBeenCalledWith(1);
    expect(apiRequest).toHaveBeenCalledTimes(2);
    expect(vi.mocked(apiRequest).mock.calls[0][1]).toMatchObject({
      headers: { "X-Idempotency-Key": "fixed-idem-key-42" },
    });
    expect(vi.mocked(apiRequest).mock.calls[1][1]).toMatchObject({
      headers: { "X-Idempotency-Key": "fixed-idem-key-42" },
    });

    // Non-transient 429 rate-limit error fails immediately without retry
    vi.mocked(apiRequest).mockReset();
    vi.mocked(apiRequest).mockRejectedValueOnce(
      new ApiError("Too many submissions", 429, null),
    );
    await expect(
      submitContactMessage({
        name: "Ada",
        email: "ada@example.com",
        message: "Rate limit check",
      }),
    ).rejects.toThrow("Too many submissions");
    expect(apiRequest).toHaveBeenCalledTimes(1);
  });
});
