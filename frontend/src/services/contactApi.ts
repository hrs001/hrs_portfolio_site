import type { ContactMessagePayload, ContactMessageResponse } from "@/types/beyond";
import { apiRequest } from "@/services/apiClient";

export function submitContactMessage(payload: ContactMessagePayload): Promise<ContactMessageResponse> {
  return apiRequest<ContactMessageResponse>("/contact/messages", {
    method: "POST",
    body: payload,
  });
}