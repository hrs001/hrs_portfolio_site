import type { JourneyContentApi } from "@/types/cmsApi";

function trimNonEmpty(items: string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item.length > 0);
}

/**
 * Aggregates per-project responsibilities from journey experience rows
 * (`experience_project_contributions` and legacy `associated_project_ids`).
 */
export function responsibilitiesForArchiveProject(
  journey: JourneyContentApi | null | undefined,
  projectId: string,
): string[] {
  if (!journey?.experience?.length || !projectId) return [];

  const collected: string[] = [];

  for (const entry of journey.experience) {
    const projectRows = entry.projects ?? [];
    if (projectRows.length > 0) {
      for (const row of projectRows) {
        if (row.project_id !== projectId) continue;
        collected.push(...trimNonEmpty(row.responsibilities));
      }
      continue;
    }

    if (entry.associated_project_ids?.includes(projectId)) {
      collected.push(...trimNonEmpty(entry.responsibilities));
    }
  }

  return collected;
}