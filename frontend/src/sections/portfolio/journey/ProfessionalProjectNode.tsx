import { Link } from "react-router-dom";

import type { JourneyAchievement } from "@/types/journey";
import type { ProjectPublic } from "@/types/project";
import { projectArchiveUrl } from "@/utils/projectArchiveUrl";

import { ProfessionalImpactMetrics } from "./ProfessionalImpactMetrics";
import styles from "./ProfessionalJourneyTimeline.module.css";

type ProfessionalProjectNodeProps = {
  project: ProjectPublic | null;
  projectId: string;
  responsibilities: string[];
  achievements: JourneyAchievement[];
};

export function ProfessionalProjectNode({
  project,
  projectId,
  responsibilities,
  achievements,
}: ProfessionalProjectNodeProps) {
  const title = project?.title ?? projectId;
  const href = projectArchiveUrl(projectId);
  const description = project?.short_description?.trim();
  const technologies =
    project?.technologies?.map((tech) => tech.trim()).filter(Boolean) ?? [];

  const titleNode = project ? (
    <Link to={href} state={{ projectId }} className={styles.titleLink}>
      {title}
    </Link>
  ) : (
    title
  );

  return (
    <li className={styles.projectItem}>
      <article className={styles.projectBody} aria-labelledby={`exp-proj-${projectId}-title`}>
        <p id={`exp-proj-${projectId}-title`} className={styles.projectTitle}>
          {titleNode}
        </p>

        {description ? <p className={styles.description}>{description}</p> : null}

        {responsibilities.length > 0 ? (
          <ul className={styles.bulletList}>
            {responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}

        <ProfessionalImpactMetrics achievements={achievements} />

        {technologies.length > 0 ? (
          <ul className={styles.techRow} aria-label="Technologies">
            {technologies.map((tech) => (
              <li key={tech}>
                <span className={styles.techTag}>{tech}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </article>
    </li>
  );
}