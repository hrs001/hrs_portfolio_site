import type {
  ContactMessagePayload,
  ContactMessageResponse,
} from "@/types/beyond";
import { ApiError, apiRequest } from "@/services/apiClient";

export type SubmitContactOptions = {
  idempotencyKey?: string;
  onColdStartRetry?: (attempt: number) => void;
};

export function isTransientContactWakeError(error: unknown): boolean {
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

export function generateContactIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `contact-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Submit a contact message through the FastAPI backend.
 * Includes an X-Idempotency-Key header and automatic retry on transient Render
 * cold-start gateway errors (502/503/504/network) so messages are neither lost
 * nor duplicated during wake-up.
 */
export async function submitContactMessage(
  payload: ContactMessagePayload,
  options: SubmitContactOptions = {},
): Promise<ContactMessageResponse> {
  const retryDelaysMs = [2_500, 5_000, 7_500];
  const headers: Record<string, string> = {};
  if (options.idempotencyKey) {
    headers["X-Idempotency-Key"] = options.idempotencyKey;
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    try {
      return await apiRequest<ContactMessageResponse>("/contact/messages", {
        method: "POST",
        headers,
        body: payload,
      });
    } catch (error) {
      lastError = error;
      if (
        attempt < retryDelaysMs.length &&
        isTransientContactWakeError(error)
      ) {
        options.onColdStartRetry?.(attempt + 1);
        await delay(retryDelaysMs[attempt]);
        continue;
      }
      throw error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Could not send message. Please try again.");
}
