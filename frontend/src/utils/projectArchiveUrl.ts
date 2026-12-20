export const PROJECT_ID_SEARCH_PARAM = "project";

export function projectArchiveUrl(projectId?: string): string {
  if (!projectId) return "/projects";
  const params = new URLSearchParams({ [PROJECT_ID_SEARCH_PARAM]: projectId });
  return `/projects?${params.toString()}`;
}