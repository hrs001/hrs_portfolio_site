import type { BeyondContactInfo, ContactMethodItem } from "@/types/beyond";

export type ResolvedContactMethod = {
  id: string;
  kind: string;
  label: string;
  href: string;
  display: string;
};

function sortByOrder<T extends { sort_order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sort_order - b.sort_order);
}

function buildHref(kind: string, value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = kind.toLowerCase();

  if (normalized === "email") {
    return trimmed.startsWith("mailto:") ? trimmed : `mailto:${trimmed}`;
  }
  if (normalized === "phone") {
    const dial = trimmed.replace(/[^\d+]/g, "");
    return dial ? `tel:${dial}` : null;
  }
  if (normalized === "whatsapp") {
    const digits = trimmed.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : null;
  }
  if (normalized === "url" || normalized === "link") {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

function displayValue(kind: string, value: string): string {
  const trimmed = value.trim();
  if (kind.toLowerCase() === "email") {
    return trimmed.replace(/^mailto:/i, "");
  }
  return trimmed;
}

function normalizeMethodLabel(kind: string, label: string): string {
  const trimmed = label.trim();
  if (/^whatsapp$/i.test(trimmed) || (!trimmed && kind.toLowerCase() === "whatsapp")) {
    return "WhatsApp";
  }
  return trimmed;
}

function mapMethod(item: ContactMethodItem): ResolvedContactMethod | null {
  const href = buildHref(item.kind, item.value);
  if (!href) return null;
  return {
    id: item.id,
    kind: item.kind,
    label: normalizeMethodLabel(item.kind, item.label),
    href,
    display: displayValue(item.kind, item.value),
  };
}

/** CMS contact methods, with optional legacy `contact.email` when methods are empty. */
export function resolveDirectContactMethods(contact: BeyondContactInfo): ResolvedContactMethod[] {
  const configured = sortByOrder(contact.methods ?? [])
    .map(mapMethod)
    .filter((item): item is ResolvedContactMethod => item !== null);

  if (configured.length > 0) return configured;

  const rawEmail = contact.email?.trim();
  if (!rawEmail) return [];

  const href = rawEmail.startsWith("mailto:") ? rawEmail : `mailto:${rawEmail}`;
  return [
    {
      id: "legacy-email",
      kind: "email",
      label: "Email",
      href,
      display: rawEmail.replace(/^mailto:/i, ""),
    },
  ];
}

export function sortSocialLinks<T extends { sort_order: number }>(items: T[]): T[] {
  return sortByOrder(items);
}

export function sortResumeEntries<T extends { sort_order: number }>(items: T[]): T[] {
  return sortByOrder(items);
}