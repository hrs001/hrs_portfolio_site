import { getSnapshotManifestUrl } from "@/config/env";
import { ApiError, apiRequest } from "@/services/apiClient";
import type {
  CmsActivateResponseApi,
  PublicPortfolioSnapshotApi,
  PublishedSnapshotManifestApi,
} from "@/types/publicSnapshot";

export function isValidPortfolioSnapshot(
  value: unknown,
): value is PublicPortfolioSnapshotApi {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.schema_version !== 1) return false;
  if (typeof record.version !== "string" || !record.version) return false;
  if (typeof record.content_hash !== "string" || !record.content_hash) return false;
  const content = record.content as Record<string, unknown> | undefined;
  if (typeof content !== "object" || content === null) return false;
  const nav = content.navigation as Record<string, unknown> | undefined;
  if (typeof nav !== "object" || nav === null || !Array.isArray(nav.sections)) {
    return false;
  }
  if (!Array.isArray(content.projects) || !Array.isArray(content.featured_projects)) {
    return false;
  }
  return true;
}

function isValidSnapshotManifest(
  value: unknown,
): value is PublishedSnapshotManifestApi {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.schema_version === 1 &&
    typeof record.version === "string" &&
    record.version.length > 0 &&
    typeof record.snapshot_url === "string" &&
    record.snapshot_url.length > 0
  );
}

async function fetchJsonFromCdn(url: string): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    throw new ApiError(
      `Snapshot CDN request failed (${response.status})`,
      response.status,
      null,
    );
  }
  return (await response.json()) as unknown;
}

/**
 * Fetch an immutable versioned snapshot JSON directly from Vercel Blob CDN.
 * Immutable URLs carry a 1-year Cache-Control header, hitting browser/edge cache cleanly.
 */
export async function fetchImmutableSnapshotByUrl(
  snapshotUrl: string,
): Promise<PublicPortfolioSnapshotApi> {
  const payload = await fetchJsonFromCdn(snapshotUrl);
  if (!isValidPortfolioSnapshot(payload)) {
    throw new Error("Invalid public portfolio snapshot payload");
  }
  return payload;
}

/**
 * Fetch consolidated snapshot from the backend API fallback (`GET /api/v1/snapshot`).
 */
export async function fetchBackendFallbackSnapshot(): Promise<PublicPortfolioSnapshotApi> {
  const payload = await apiRequest<PublicPortfolioSnapshotApi>("/snapshot");
  if (!isValidPortfolioSnapshot(payload)) {
    throw new Error("Invalid fallback portfolio snapshot payload");
  }
  return payload;
}

/**
 * Process A: Load consolidated public portfolio content from central Vercel Blob CDN
 * (`latest.json` -> immutable `portfolio-<hash>.json`), with automatic fallback to
 * `GET /api/v1/snapshot` if Blob is unconfigured or temporarily unreachable.
 */
export async function fetchPortfolioSnapshot(): Promise<PublicPortfolioSnapshotApi> {
  const manifestUrl = getSnapshotManifestUrl();
  if (!manifestUrl) {
    return fetchBackendFallbackSnapshot();
  }

  try {
    const manifestOrSnapshot = await fetchJsonFromCdn(manifestUrl);
    if (isValidPortfolioSnapshot(manifestOrSnapshot)) {
      return manifestOrSnapshot;
    }
    if (!isValidSnapshotManifest(manifestOrSnapshot)) {
      throw new Error("Invalid snapshot manifest payload");
    }
    return await fetchImmutableSnapshotByUrl(manifestOrSnapshot.snapshot_url);
  } catch {
    return fetchBackendFallbackSnapshot();
  }
}

function isTransientWakeError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof ApiError) {
    return error.status === 502 || error.status === 503 || error.status === 504;
  }
  return false;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Process B: Lightweight background request to wake Render and run CMS -> Blob sync check.
 * Retries transient gateway errors (502/503/504/network) gently while Render spins up.
 */
export async function activateBackendAndSyncCms(
  knownVersion: string | null = null,
): Promise<CmsActivateResponseApi> {
  const retryDelaysMs = [3_000, 6_000];
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    try {
      return await apiRequest<CmsActivateResponseApi>("/cms/activate", {
        method: "POST",
        body: {
          known_version: knownVersion,
        },
      });
    } catch (error) {
      lastError = error;
      if (attempt < retryDelaysMs.length && isTransientWakeError(error)) {
        await delay(retryDelaysMs[attempt]);
        continue;
      }
      throw error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Backend activation failed");
}
