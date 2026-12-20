import type { ProfessionalExperience } from "@/types/journey";
import type { ProjectSummary } from "@/types/project";
import { ProfessionalTimelineEntry } from "./ProfessionalTimelineEntry";
import styles from "./Timeline.module.css";

type ProfessionalTimelineProps = {
  entries: ProfessionalExperience[];
  projectsById: Map<string, ProjectSummary>;
};

export function ProfessionalTimeline({ entries, projectsById }: ProfessionalTimelineProps) {
  if (entries.length === 0) return null;

  return (
    <ol className={`${styles.timeline} ${styles.timelineProfessional}`}>
      {entries.map((entry) => (
        <ProfessionalTimelineEntry
          key={entry.id}
          entry={entry}
          projectsById={projectsById}
        />
      ))}
    </ol>
  );
}