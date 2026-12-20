import type { Achievement } from "@/types/work";
import { AchievementEntry } from "./AchievementEntry";
import styles from "./AchievementList.module.css";
import timelineStyles from "./WorkImpactTimeline.module.css";

type AchievementListProps = {
  achievements: Achievement[];
};

export function AchievementList({ achievements }: AchievementListProps) {
  if (achievements.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="achievements-heading">
      <h2 id="achievements-heading" className={`type-heading ${styles.heading}`}>
        Achievements &amp; Competitions
      </h2>
      <ol className={timelineStyles.timeline}>
        {achievements.map((item) => (
          <AchievementEntry key={item.id} achievement={item} />
        ))}
      </ol>
    </section>
  );
}