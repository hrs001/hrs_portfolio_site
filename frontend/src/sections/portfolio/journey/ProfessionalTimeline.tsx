import type { ProfessionalExperience } from "@/types/journey";
import type { ProjectSummary } from "@/types/project";

import { ProfessionalExperienceGroup } from "./ProfessionalExperienceGroup";
import styles from "./ProfessionalJourneyTimeline.module.css";

type ProfessionalTimelineProps = {
  entries: ProfessionalExperience[];
  projectsById: Map<string, ProjectSummary>;
};

export function ProfessionalTimeline({ entries, projectsById }: ProfessionalTimelineProps) {
  if (entries.length === 0) return null;

  return (
    <div className={styles.sequence}>
      {entries.map((entry) => (
        <ProfessionalExperienceGroup
          key={entry.id}
          entry={entry}
          projectsById={projectsById}
        />
      ))}
    </div>
  );
}