import { type UseQueryResult } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import type { FetchProjectsOptions } from "@/services/projectsApi";
import type { ProjectListResponse, ProjectPublic } from "@/types/project";
import type { PublicPortfolioSnapshotApi } from "@/types/publicSnapshot";

export type ProjectListScope = "archive" | "featured";

export function useProjects(options: FetchProjectsOptions = {}) {
  const featured = options.featured ?? false;
  const select = useCallback(
    (snapshot: PublicPortfolioSnapshotApi): ProjectListResponse => ({
      items: featured
        ? snapshot.content.featured_projects
        : snapshot.content.projects,
    }),
    [featured],
  );

  return usePortfolioSnapshot({ select });
}

export function useFeaturedProjects() {
  return useProjects({ featured: true });
}

export function useProjectDetail(projectId: string | null) {
  const select = useCallback(
    (snapshot: PublicPortfolioSnapshotApi): ProjectPublic | null => {
      if (!projectId) return null;
      return (
        snapshot.content.projects.find(
          (project) => project.project_id === projectId,
        ) ?? null
      );
    },
    [projectId],
  );

  return usePortfolioSnapshot({
    enabled: Boolean(projectId),
    select,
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
  const { data, isSuccess, isError, isPending } = query;
  const projects = useMemo(
    () =>
      resolvePublishedProjectItems({
        data,
        isSuccess,
        isError,
        isPending,
      }),
    [data, isSuccess, isError, isPending],
  );
  const isLoadError = query.isError;

  return { projects, query, isLoadError };
}

export type ProjectsQueryResult = ReturnType<typeof useProjects>;

export function projectsFromQuery(
  data: ProjectListResponse | undefined,
): ProjectListResponse["items"] {
  return data?.items ?? [];
}
