import type { PositionOfResponsibility } from "@/types/work";
import { ResponsibilityTimelineEntry } from "./ResponsibilityTimelineEntry";
import styles from "./ResponsibilityTimeline.module.css";
import timelineStyles from "./WorkImpactTimeline.module.css";

type ResponsibilityTimelineProps = {
  positions: PositionOfResponsibility[];
};

export function ResponsibilityTimeline({ positions }: ResponsibilityTimelineProps) {
  if (positions.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="por-heading">
      <h2 id="por-heading" className={`type-heading ${styles.sectionHeading}`}>
        Positions of Responsibility
      </h2>
      <ol className={timelineStyles.timeline}>
        {positions.map((entry) => (
          <ResponsibilityTimelineEntry key={entry.id} entry={entry} />
        ))}
      </ol>
    </section>
  );
}