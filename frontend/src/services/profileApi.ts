import { apiRequest } from "@/services/apiClient";
import type { ProfileConnectionsContent } from "@/types/profile";
import type { ProfileApiResponse } from "@/types/profileApi";

function nonEmpty(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function mapProfileConnections(api: ProfileApiResponse): ProfileConnectionsContent {
  const components = api.components ?? {};
  const resumeUrl = nonEmpty(components.resume?.file_url);
  const resume =
    resumeUrl !== null
      ? {
          label: nonEmpty(components.resume?.label) ?? "Download Resume",
          fileUrl: resumeUrl,
        }
      : null;

  const socialLinks = (components.social_links?.items ?? [])
    .filter((item) => nonEmpty(item.url))
    .map((item) => ({
      id: item.id,
      platform: item.platform,
      label: item.label,
      url: item.url.trim(),
      icon: item.icon,
      sort_order: item.sort_order ?? 0,
    }))
    .sort((a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label));

  const contactHref = nonEmpty(components.contact_cta?.href);
  const contactCta =
    contactHref !== null
      ? {
          label: nonEmpty(components.contact_cta?.label) ?? "Contact",
          href: contactHref,
        }
      : null;

  const status = nonEmpty(components.availability?.status);
  const availability =
    status !== null
      ? {
          status,
          detail: nonEmpty(components.availability?.detail ?? undefined),
        }
      : null;

  return { resume, socialLinks, contactCta, availability };
}

export async function fetchProfileConnections(): Promise<ProfileConnectionsContent> {
  const response = await apiRequest<ProfileApiResponse>("/profile");
  return mapProfileConnections(response);
}