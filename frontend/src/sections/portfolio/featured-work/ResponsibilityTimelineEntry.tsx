import type { PositionOfResponsibility } from "@/types/work";
import { formatRoleDuration } from "@/utils/formatDateRange";
import timelineStyles from "./WorkImpactTimeline.module.css";

type ResponsibilityTimelineEntryProps = {
  entry: PositionOfResponsibility;
};

export function ResponsibilityTimelineEntry({ entry }: ResponsibilityTimelineEntryProps) {
  const duration = formatRoleDuration(entry.startDate, entry.endDate, entry.isPresent);

  return (
    <li className={timelineStyles.entry}>
      <div className={timelineStyles.marker} aria-hidden />
      <div className={timelineStyles.body}>
        <p className={timelineStyles.metaLine}>
          <span>{entry.roleTitle}</span>
          {" · "}
          <span>{entry.organization}</span>
          {" · "}
          <span className={timelineStyles.metaMuted}>{duration}</span>
        </p>
        {entry.responsibilities.length > 0 ? (
          <ul className={timelineStyles.bulletList}>
            {entry.responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
        {entry.outcomes ? <p className={timelineStyles.outcomes}>{entry.outcomes}</p> : null}
      </div>
    </li>
  );
}