import type { JourneyAchievement } from "@/types/journey";
import { partitionJourneyAchievements } from "@/utils/journeyImpactMetrics";

import styles from "./ProfessionalJourneyTimeline.module.css";

type ProfessionalImpactMetricsProps = {
  achievements: JourneyAchievement[];
};

export function ProfessionalImpactMetrics({ achievements }: ProfessionalImpactMetricsProps) {
  const { metrics, textOnly } = partitionJourneyAchievements(achievements);

  if (metrics.length === 0 && textOnly.length === 0) {
    return null;
  }

  return (
    <div className={styles.impactSection}>
      {metrics.length > 0 ? (
        <ul className={styles.impactGrid} aria-label="Impact">
          {metrics.map((item) => (
            <li key={item.id} className={styles.impactMetric}>
              <p className={styles.impactFigure}>{item.highlight}</p>
              <p className={styles.impactLabel}>{item.text}</p>
            </li>
          ))}
        </ul>
      ) : null}

      {textOnly.length > 0 ? (
        <ul className={styles.impactTextList}>
          {textOnly.map((item) => (
            <li key={item.id} className={styles.impactTextItem}>
              {item.text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}