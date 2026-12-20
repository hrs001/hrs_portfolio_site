export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "hrs-portfolio-theme";

function readFromStorage(storage: Storage): ThemeMode | null {
  const value = storage.getItem(STORAGE_KEY);
  if (value === "light" || value === "dark") return value;
  return null;
}

export function getStoredTheme(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  try {
    const fromLocal = readFromStorage(localStorage);
    if (fromLocal) return fromLocal;
  } catch {
    // localStorage unavailable
  }
  try {
    return readFromStorage(sessionStorage);
  } catch {
    return null;
  }
}

/** Light when no saved manual preference (device appearance is ignored). */
export function resolveInitialTheme(): ThemeMode {
  return getStoredTheme() ?? "light";
}

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.dataset.theme = mode;
}

export function persistTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
    return;
  } catch {
    // fall through
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // no persistence available
  }
}