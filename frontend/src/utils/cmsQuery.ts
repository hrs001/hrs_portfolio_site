import { ApiError } from "@/services/apiClient";

export function isContentCacheNotReady(error: unknown): boolean {
  return error instanceof ApiError && error.status === 503;
}

export function isSectionNotPublished(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

const MAX_CACHE_RETRIES = 5;

export function contentCacheRetry(failureCount: number, error: unknown): boolean {
  if (isContentCacheNotReady(error)) {
    return failureCount < MAX_CACHE_RETRIES;
  }
  return failureCount < 1;
}

export function contentCacheRetryDelay(attemptIndex: number): number {
  return Math.min(750 * 2 ** attemptIndex, 8_000);
}