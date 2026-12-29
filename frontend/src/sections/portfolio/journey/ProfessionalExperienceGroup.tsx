import type { ProfessionalExperience } from "@/types/journey";
import type { ProjectPublic } from "@/types/project";
import { formatRoleDuration } from "@/utils/formatDateRange";
import {
  hasNestedProjects,
  resolveExperienceProjects,
} from "@/utils/journeyExperience";

import { ProfessionalExperienceContribution } from "./ProfessionalExperienceContribution";
import { ProfessionalProjectNode } from "./ProfessionalProjectNode";
import styles from "./ProfessionalJourneyTimeline.module.css";

type ProfessionalExperienceGroupProps = {
  entry: ProfessionalExperience;
  projectsById: Map<string, ProjectPublic>;
};

export function ProfessionalExperienceGroup({
  entry,
  projectsById,
}: ProfessionalExperienceGroupProps) {
  const duration = formatRoleDuration(entry.startDate, entry.endDate, entry.isPresent);
  const nested = hasNestedProjects(entry);
  const resolvedProjects = resolveExperienceProjects(entry, projectsById);

  const legacyCompanyLevelContent =
    !nested &&
    resolvedProjects.length > 1 &&
    (entry.responsibilities.length > 0 || entry.achievements.length > 0);

  const legacyNoProjects =
    !nested && resolvedProjects.length === 0 && entry.associatedProjectIds.length === 0;

  const showContributionBeforeProjects =
    legacyCompanyLevelContent ||
    (legacyNoProjects && (entry.responsibilities.length > 0 || entry.achievements.length > 0));

  const contributionResponsibilities = legacyCompanyLevelContent || legacyNoProjects
    ? entry.responsibilities
    : [];
  const contributionAchievements = legacyCompanyLevelContent || legacyNoProjects
    ? entry.achievements
    : [];

  const hasRightColumnContent =
    resolvedProjects.length > 0 || showContributionBeforeProjects;

  return (
    <div className={styles.experienceRow}>
      <div className={styles.companyCol}>
        <p className={styles.org}>{entry.organization}</p>
        <p className={styles.role}>{entry.role}</p>
        <p className={styles.duration}>{duration}</p>
        {entry.companyIntroduction ? (
          <p className={styles.companyIntro}>{entry.companyIntroduction}</p>
        ) : null}
      </div>

      {hasRightColumnContent ? (
        <ol className={styles.projectsCol}>
          {showContributionBeforeProjects ? (
            <ProfessionalExperienceContribution
              responsibilities={contributionResponsibilities}
              achievements={contributionAchievements}
            />
          ) : null}
          {resolvedProjects.map((item) => (
            <ProfessionalProjectNode
              key={item.projectId}
              project={item.project}
              projectId={item.projectId}
              responsibilities={item.responsibilities}
              achievements={item.achievements}
            />
          ))}
        </ol>
      ) : (
        <div className={styles.projectsCol} aria-hidden />
      )}
    </div>
  );
}