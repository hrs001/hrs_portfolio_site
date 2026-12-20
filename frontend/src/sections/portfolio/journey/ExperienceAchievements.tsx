import type { JourneyAchievement } from "@/types/journey";
import styles from "./ExperienceAchievements.module.css";

type ExperienceAchievementsProps = {
  achievements: JourneyAchievement[];
  /** When set, that achievement highlight is already shown on the project title row. */
  titleRowHighlightId?: string | null;
  compact?: boolean;
};

export function ExperienceAchievements({
  achievements,
  titleRowHighlightId = null,
  compact = false,
}: ExperienceAchievementsProps) {
  if (achievements.length === 0) return null;

  if (compact) {
    return (
      <ul className={styles.compactList}>
        {achievements.map((item) => (
          <li key={item.id} className={styles.compactItem}>
            {item.highlight && item.id !== titleRowHighlightId ? (
              <span className={styles.compactMetric}>{item.highlight}</span>
            ) : null}
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={styles.block}>
      <p className={`type-label ${styles.label}`}>Achievements</p>
      <ul className={styles.list}>
        {achievements.map((item) => (
          <li key={item.id} className={styles.item}>
            {item.highlight ? <span className={styles.metric}>{item.highlight}</span> : null}
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}