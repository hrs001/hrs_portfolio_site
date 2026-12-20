import type { ProfessionalExperience } from "@/types/journey";
import type { ProjectSummary } from "@/types/project";
import { formatRoleDuration } from "@/utils/formatDateRange";
import {
  hasNestedProjects,
  resolveExperienceProjects,
} from "@/utils/journeyExperience";
import { AssociatedProjectPreview } from "./AssociatedProjectPreview";
import { ExperienceAchievements } from "./ExperienceAchievements";
import { ExperienceProjectBlock } from "./ExperienceProjectBlock";
import { InlineMetaRow } from "./InlineMetaRow";
import styles from "./Timeline.module.css";

type ProfessionalTimelineEntryProps = {
  entry: ProfessionalExperience;
  projectsById: Map<string, ProjectSummary>;
};

export function ProfessionalTimelineEntry({
  entry,
  projectsById,
}: ProfessionalTimelineEntryProps) {
  const duration = formatRoleDuration(entry.startDate, entry.endDate, entry.isPresent);
  const nested = hasNestedProjects(entry);
  const resolvedProjects = resolveExperienceProjects(entry, projectsById);

  const legacyMultiProject =
    !nested &&
    entry.associatedProjectIds.length > 1 &&
    (entry.responsibilities.length > 0 || entry.achievements.length > 0);

  return (
    <li className={styles.entry}>
      <div className={styles.marker} aria-hidden />
      <div className={styles.body}>
        <InlineMetaRow
          primary={<p className={`type-heading ${styles.org}`}>{entry.organization}</p>}
          secondary={<span className={`type-label ${styles.durationInline}`}>{duration}</span>}
        />
        <p className={`type-body ${styles.roleSupporting}`}>{entry.role}</p>

        {entry.companyIntroduction ? (
          <p className={`type-body ${styles.companyIntro}`}>{entry.companyIntroduction}</p>
        ) : null}

        {legacyMultiProject ? (
          <>
            {entry.responsibilities.length > 0 ? (
              <ul className={styles.bulletList}>
                {entry.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            <ExperienceAchievements achievements={entry.achievements} compact />
          </>
        ) : null}

        {!nested && entry.associatedProjectIds.length === 0 ? (
          <>
            {entry.responsibilities.length > 0 ? (
              <ul className={styles.bulletList}>
                {entry.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            <ExperienceAchievements achievements={entry.achievements} compact />
          </>
        ) : null}

        {resolvedProjects.length > 0 ? (
          <div className={styles.projectNest}>
            {resolvedProjects.map((item) =>
              nested || entry.associatedProjectIds.length === 1 ? (
                <ExperienceProjectBlock
                  key={item.projectId}
                  project={item.project}
                  projectId={item.projectId}
                  responsibilities={item.responsibilities}
                  achievements={item.achievements}
                />
              ) : item.project ? (
                <AssociatedProjectPreview key={item.projectId} project={item.project} />
              ) : null,
            )}
          </div>
        ) : null}
      </div>
    </li>
  );
}