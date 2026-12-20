import type { ExperienceProjectContribution, JourneyAchievement, ProfessionalExperience } from "@/types/journey";
import type { ProjectPublic } from "@/types/project";

export type ResolvedExperienceProject = {
  projectId: string;
  project: ProjectPublic | null;
  responsibilities: string[];
  achievements: JourneyAchievement[];
};

export function hasNestedProjects(entry: ProfessionalExperience): boolean {
  return Array.isArray(entry.projects) && entry.projects.length > 0;
}

export function resolveExperienceProjects(
  entry: ProfessionalExperience,
  projectsById: Map<string, ProjectPublic>,
): ResolvedExperienceProject[] {
  if (hasNestedProjects(entry)) {
    return (entry.projects as ExperienceProjectContribution[]).map((item) => ({
      projectId: item.projectId,
      project: projectsById.get(item.projectId) ?? null,
      responsibilities: item.responsibilities ?? [],
      achievements: item.achievements ?? [],
    }));
  }

  if (entry.associatedProjectIds.length === 0) {
    return [];
  }

  if (entry.associatedProjectIds.length === 1) {
    const projectId = entry.associatedProjectIds[0];
    return [
      {
        projectId,
        project: projectsById.get(projectId) ?? null,
        responsibilities: entry.responsibilities,
        achievements: entry.achievements,
      },
    ];
  }

  return entry.associatedProjectIds.map((projectId) => ({
    projectId,
    project: projectsById.get(projectId) ?? null,
    responsibilities: [],
    achievements: [],
  }));
}