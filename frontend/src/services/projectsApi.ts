import { apiRequest } from "@/services/apiClient";
import type { ProjectListResponse, ProjectPublic } from "@/types/project";

export type FetchProjectsOptions = {
  featured?: boolean;
};

export function fetchProjects(options: FetchProjectsOptions = {}): Promise<ProjectListResponse> {
  const query = options.featured ? "?featured=true" : "";
  return apiRequest<ProjectListResponse>(`/projects${query}`);
}

export function fetchProjectById(projectId: string): Promise<ProjectPublic> {
  const encoded = encodeURIComponent(projectId);
  return apiRequest<ProjectPublic>(`/projects/${encoded}`);
}