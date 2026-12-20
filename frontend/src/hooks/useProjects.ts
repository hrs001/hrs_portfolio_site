import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  projectsFeaturedListFixture,
  projectsListFixture,
} from "@/fixtures/projects.fixture";
import { fetchProjectById, fetchProjects, type FetchProjectsOptions } from "@/services/projectsApi";
import type { ProjectListResponse, ProjectPublic } from "@/types/project";

export type ProjectListScope = "archive" | "featured";

const PLACEHOLDER_BY_SCOPE: Record<ProjectListScope, ProjectListResponse> = {
  archive: projectsListFixture,
  featured: projectsFeaturedListFixture,
};

export function useProjects(options: FetchProjectsOptions = {}) {
  const featured = options.featured ?? false;
  const scope: ProjectListScope = featured ? "featured" : "archive";

  return useQuery({
    queryKey: ["projects", scope],
    queryFn: () => fetchProjects(options),
    placeholderData: PLACEHOLDER_BY_SCOPE[scope],
    staleTime: 60_000,
  });
}

export function useFeaturedProjects() {
  return useProjects({ featured: true });
}

export function useProjectDetail(projectId: string | null) {
  return useQuery({
    queryKey: ["projects", "detail", projectId],
    queryFn: () => fetchProjectById(projectId!),
    enabled: Boolean(projectId),
    staleTime: 60_000,
  });
}

type ProjectListQuery = Pick<
  UseQueryResult<ProjectListResponse, Error>,
  "data" | "isError" | "isSuccess"
>;

/** Published project items for UI — empty on successful empty API; fixtures only when the request failed. */
export function resolvePublishedProjectItems(
  query: ProjectListQuery,
  scope: ProjectListScope,
): ProjectPublic[] {
  if (query.isSuccess) {
    return query.data?.items ?? [];
  }
  if (query.isError) {
    return PLACEHOLDER_BY_SCOPE[scope].items;
  }
  return query.data?.items ?? [];
}

export function useResolvedProjectList(scope: ProjectListScope) {
  const query = useProjects({ featured: scope === "featured" });
  const projects = useMemo(
    () => resolvePublishedProjectItems(query, scope),
    [query, scope],
  );
  const isPreviewFallback = query.isError;

  return { projects, query, isPreviewFallback };
}

export type ProjectsQueryResult = ReturnType<typeof useProjects>;

export function projectsFromQuery(data: ProjectListResponse | undefined): ProjectListResponse["items"] {
  return data?.items ?? [];
}