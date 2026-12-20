/** Returns a section element id when href is an in-page hash on the portfolio page. */
export function inPageSectionIdFromHref(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed.startsWith("#") && !trimmed.includes("#")) {
    return null;
  }
  const hashIndex = trimmed.indexOf("#");
  const path = hashIndex > 0 ? trimmed.slice(0, hashIndex) : "";
  if (path && path !== "/" && !path.endsWith("/")) {
    return null;
  }
  const id = trimmed.slice(hashIndex + 1);
  return id.length > 0 ? id : null;
}