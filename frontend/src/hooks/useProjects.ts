import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchProjectById, fetchProjects, type FetchProjectsOptions } from "@/services/projectsApi";
import type { ProjectListResponse, ProjectPublic } from "@/types/project";
import { queryKeys } from "@/hooks/queryKeys";

export type ProjectListScope = "archive" | "featured";

export function useProjects(options: FetchProjectsOptions = {}) {
  const featured = options.featured ?? false;
  const scope: ProjectListScope = featured ? "featured" : "archive";

  return useQuery({
    queryKey: queryKeys.projects(scope),
    queryFn: () => fetchProjects(options),
    staleTime: 60_000,
  });
}

export function useFeaturedProjects() {
  return useProjects({ featured: true });
}

export function useProjectDetail(projectId: string | null) {
  return useQuery({
    queryKey: projectId ? queryKeys.projectDetail(projectId) : ["projects", "detail", "disabled"],
    queryFn: () => fetchProjectById(projectId!),
    enabled: Boolean(projectId),
    staleTime: 60_000,
  });
}

type ProjectListQuery = Pick<
  UseQueryResult<ProjectListResponse, Error>,
  "data" | "isError" | "isSuccess" | "isPending"
>;

export function resolvePublishedProjectItems(
  query: ProjectListQuery,
): ProjectPublic[] {
  if (query.isSuccess) {
    return query.data?.items ?? [];
  }
  return [];
}

export function useResolvedProjectList(scope: ProjectListScope) {
  const query = useProjects({ featured: scope === "featured" });
  const projects = useMemo(
    () => resolvePublishedProjectItems(query),
    [query.data, query.isSuccess, query.isError, query.isPending],
  );
  const isLoadError = query.isError;

  return { projects, query, isLoadError };
}

export type ProjectsQueryResult = ReturnType<typeof useProjects>;

export function projectsFromQuery(data: ProjectListResponse | undefined): ProjectListResponse["items"] {
  return data?.items ?? [];
}