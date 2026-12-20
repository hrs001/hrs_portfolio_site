import { Link } from "react-router-dom";
import type { JourneyAchievement } from "@/types/journey";
import type { ProjectPublic } from "@/types/project";
import { projectArchiveUrl } from "@/utils/projectArchiveUrl";
import { ExperienceAchievements } from "./ExperienceAchievements";
import { InlineMetaRow } from "./InlineMetaRow";
import styles from "./ExperienceProjectBlock.module.css";

type ExperienceProjectBlockProps = {
  project: ProjectPublic | null;
  projectId: string;
  responsibilities: string[];
  achievements: JourneyAchievement[];
};

function resolveTitleRowHighlight(achievements: JourneyAchievement[]): JourneyAchievement | null {
  return achievements.find((item) => Boolean(item.highlight)) ?? null;
}

export function ExperienceProjectBlock({
  project,
  projectId,
  responsibilities,
  achievements,
}: ExperienceProjectBlockProps) {
  const title = project?.title ?? projectId;
  const href = projectArchiveUrl(projectId);
  const titleHighlight = resolveTitleRowHighlight(achievements);

  const titleNode = project ? (
    <Link to={href} state={{ projectId }} className={`type-interactive ${styles.titleLink}`}>
      {title}
    </Link>
  ) : (
    <span className="type-interactive">{title}</span>
  );

  return (
    <article className={styles.block} aria-labelledby={`exp-proj-${projectId}-title`}>
      <InlineMetaRow
        primary={
          <p id={`exp-proj-${projectId}-title`} className={`type-heading ${styles.titlePrimary}`}>
            {titleNode}
          </p>
        }
        secondary={
          titleHighlight ? (
            <span className={`type-heading ${styles.titleMetric}`}>{titleHighlight.highlight}</span>
          ) : (
            <span className="sr-only">Project</span>
          )
        }
        secondaryClassName={titleHighlight ? styles.titleMetricWrap : styles.titleMetricEmpty}
      />

      {responsibilities.length > 0 ? (
        <ul className={styles.bulletList}>
          {responsibilities.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}

      <ExperienceAchievements
        achievements={achievements}
        titleRowHighlightId={titleHighlight?.id ?? null}
        compact
      />
    </article>
  );
}