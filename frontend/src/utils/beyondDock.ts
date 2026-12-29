import type { PhilosophyItem } from "@/types/beyond";

export function sortByOrder<T extends { sort_order: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.sort_order - b.sort_order);
}

/** The single quote shown above the Dock: the first visible `quote` entry. */
export function selectBeyondQuote(items: readonly PhilosophyItem[]): PhilosophyItem | null {
  return sortByOrder(items).find((item) => item.variant === "quote" && item.body.trim()) ?? null;
}

/** Only absolute http(s) URLs are linkable; published snapshots may predate backend validation. */
export function safeExternalUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    return url.hostname ? trimmed : null;
  } catch {
    return null;
  }
}

export function bookAccessibleName(title: string, author: string | null): string {
  const byline = author?.trim();
  return byline ? `${title} by ${byline}` : title;
}
