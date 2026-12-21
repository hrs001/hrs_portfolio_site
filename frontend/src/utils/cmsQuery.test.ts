import { describe, expect, it } from "vitest";
import { ApiError } from "@/services/apiClient";
import {
  contentCacheRetry,
  contentCacheRetryDelay,
  isContentCacheNotReady,
  isSectionNotPublished,
} from "@/utils/cmsQuery";

describe("cmsQuery", () => {
  it("detects cache-not-ready 503 errors", () => {
    expect(isContentCacheNotReady(new ApiError("Content cache is not ready", 503, {}))).toBe(true);
    expect(isContentCacheNotReady(new ApiError("Not found", 404, {}))).toBe(false);
  });

  it("detects unpublished section 404 errors", () => {
    expect(isSectionNotPublished(new ApiError("Hero not published", 404, {}))).toBe(true);
    expect(isSectionNotPublished(new ApiError("Service down", 503, {}))).toBe(false);
  });

  it("retries 503 up to five times only", () => {
    const err = new ApiError("Content cache is not ready", 503, {});
    expect(contentCacheRetry(0, err)).toBe(true);
    expect(contentCacheRetry(4, err)).toBe(true);
    expect(contentCacheRetry(5, err)).toBe(false);
  });

  it("applies bounded exponential backoff", () => {
    expect(contentCacheRetryDelay(0)).toBe(750);
    expect(contentCacheRetryDelay(4)).toBeLessThanOrEqual(8_000);
  });
});