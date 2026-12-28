import { createContext, useContext } from "react";

export type BackendActivationStatus =
  | "idle"
  | "activating"
  | "ready"
  | "unavailable";

export const BackendActivationContext =
  createContext<BackendActivationStatus>("idle");

export function useBackendStatus(): BackendActivationStatus {
  return useContext(BackendActivationContext);
}
