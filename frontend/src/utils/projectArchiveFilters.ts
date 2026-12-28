import type { ProjectPublic } from "@/types/project";

export type ProjectArchiveFilterState = {
  technologies: string[];
  categories: string[];
};

export const EMPTY_PROJECT_ARCHIVE_FILTERS: ProjectArchiveFilterState = {
  technologies: [],
  categories: [],
};

/**
 * Normalizes synonymous or inconsistent technology tags from CMS sheets
 * (e.g. merging bare "GPT" into "GPT-4" so filter pills and cards stay unified).
 */
const TECH_CANONICAL_ALIASES: Record<string, string> = {
  gpt: "GPT-4",
  "gpt-4": "GPT-4",
};

export function normalizeTechnologyTag(tag: string): string {
  const trimmed = tag.trim();
  if (!trimmed) return "";
  const mapped = TECH_CANONICAL_ALIASES[trimmed.toLowerCase()];
  return mapped ?? trimmed;
}

function uniqueSorted(values: Iterable<string>): string[] {
  const set = new Set<string>();
  for (const value of values) {
    const trimmed = value.trim();
    if (trimmed) set.add(trimmed);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function deriveTechnologyOptions(projects: ProjectPublic[]): string[] {
  return uniqueSorted(
    projects.flatMap((project) => project.technologies.map(normalizeTechnologyTag)),
  );
}

export function deriveCategoryOptions(projects: ProjectPublic[]): string[] {
  return uniqueSorted(projects.flatMap((project) => project.categories));
}

export function countActiveProjectArchiveFilters(filters: ProjectArchiveFilterState): number {
  return filters.technologies.length + filters.categories.length;
}

export function hasActiveProjectArchiveFilters(filters: ProjectArchiveFilterState): boolean {
  return countActiveProjectArchiveFilters(filters) > 0;
}

export function filterArchiveProjects(
  projects: ProjectPublic[],
  filters: ProjectArchiveFilterState,
): ProjectPublic[] {
  const { technologies, categories } = filters;

  if (technologies.length === 0 && categories.length === 0) {
    return projects;
  }

  return projects.filter((project) => {
    if (technologies.length > 0) {
      const projectTechs = new Set(
        project.technologies.map(normalizeTechnologyTag).filter(Boolean),
      );
      if (!technologies.some((tech) => projectTechs.has(normalizeTechnologyTag(tech)))) {
        return false;
      }
    }

    if (categories.length > 0) {
      const projectCategories = new Set(
        project.categories.map((item) => item.trim()).filter(Boolean),
      );
      if (!categories.some((category) => projectCategories.has(category))) {
        return false;
      }
    }

    return true;
  });
}

export function toggleFilterValue(values: string[], value: string): string[] {
  if (values.includes(value)) {
    return values.filter((item) => item !== value);
  }
  return [...values, value];
}
