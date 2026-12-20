import type { ProjectPublic } from "@/types/project";

export function buildProjectMapById(projects: ProjectPublic[]): Map<string, ProjectPublic> {
  return new Map(projects.map((project) => [project.project_id, project]));
}