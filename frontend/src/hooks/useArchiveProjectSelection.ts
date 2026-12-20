import { useEffect, useMemo } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import type { ProjectPublic } from "@/types/project";
import { PROJECT_ID_SEARCH_PARAM } from "@/utils/projectArchiveUrl";

type LocationState = {
  projectId?: string;
};

export function useArchiveProjectSelection(projects: ProjectPublic[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const stateId = (location.state as LocationState | null)?.projectId;

  const paramId = searchParams.get(PROJECT_ID_SEARCH_PARAM);

  useEffect(() => {
    if (!stateId) return;
    if (stateId === paramId) return;
    const exists = projects.some((p) => p.project_id === stateId);
    if (!exists) return;
    setSearchParams({ [PROJECT_ID_SEARCH_PARAM]: stateId }, { replace: true });
  }, [stateId, paramId, projects, setSearchParams]);

  useEffect(() => {
    if (projects.length === 0) {
      if (!paramId) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(PROJECT_ID_SEARCH_PARAM);
          return next;
        },
        { replace: true },
      );
      return;
    }
    const firstId = projects[0]!.project_id;
    const paramValid = Boolean(paramId && projects.some((p) => p.project_id === paramId));
    if (paramValid) return;
    if (paramId === firstId) return;
    setSearchParams({ [PROJECT_ID_SEARCH_PARAM]: firstId }, { replace: true });
  }, [paramId, projects, setSearchParams]);

  const selectedId = useMemo(() => {
    if (projects.length === 0) return null;
    if (paramId && projects.some((p) => p.project_id === paramId)) {
      return paramId;
    }
    return projects[0]!.project_id;
  }, [paramId, projects]);

  const selected = useMemo(
    () => projects.find((p) => p.project_id === selectedId) ?? null,
    [projects, selectedId],
  );

  const selectProject = (projectId: string) => {
    setSearchParams({ [PROJECT_ID_SEARCH_PARAM]: projectId });
  };

  return { selectedId, selected, selectProject };
}