import type { AcademicEntry } from "@/types/journey";
import { AcademicTimelineEntry } from "./AcademicTimelineEntry";
import styles from "./Timeline.module.css";

type AcademicTimelineProps = {
  entries: AcademicEntry[];
};

export function AcademicTimeline({ entries }: AcademicTimelineProps) {
  if (entries.length === 0) return null;

  return (
    <ol className={`${styles.timeline} ${styles.timelineAcademic}`}>
      {entries.map((entry) => (
        <AcademicTimelineEntry key={entry.id} entry={entry} />
      ))}
    </ol>
  );
}