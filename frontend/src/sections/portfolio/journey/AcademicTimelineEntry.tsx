import type { AcademicEntry } from "@/types/journey";
import { formatYearRange } from "@/utils/formatDateRange";
import { InlineMetaRow } from "./InlineMetaRow";
import styles from "./Timeline.module.css";
import courseworkStyles from "./AcademicTimelineEntry.module.css";

type AcademicTimelineEntryProps = {
  entry: AcademicEntry;
};

export function AcademicTimelineEntry({ entry }: AcademicTimelineEntryProps) {
  const duration = formatYearRange(entry.startDate, entry.endDate, entry.isPresent);

  return (
    <li className={styles.entry}>
      <div className={styles.marker} aria-hidden />
      <div className={styles.body}>
        <InlineMetaRow
          primary={<p className={`type-heading ${styles.org}`}>{entry.institution}</p>}
          secondary={<span className={`type-label ${styles.durationInline}`}>{duration}</span>}
        />

        <InlineMetaRow
          primary={<p className={`type-body ${courseworkStyles.degree}`}>{entry.degree}</p>}
          secondary={
            entry.cgpa ? (
              <span className={`type-body ${courseworkStyles.cgpa}`}>CGPA: {entry.cgpa}</span>
            ) : (
              <span className="sr-only">Qualification</span>
            )
          }
          secondaryClassName={entry.cgpa ? courseworkStyles.cgpaWrap : courseworkStyles.cgpaEmpty}
        />

        {entry.coursework.length > 0 ? (
          <div className={courseworkStyles.courseworkRow}>
            <span className={`type-label ${courseworkStyles.inlineLabel}`}>Relevant coursework</span>
            <ul className={courseworkStyles.tagList}>
              {entry.coursework.map((course) => (
                <li key={course} className={courseworkStyles.tag}>
                  {course}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {entry.additionalDetails ? (
          <p className={`type-body ${courseworkStyles.details}`}>{entry.additionalDetails}</p>
        ) : null}
      </div>
    </li>
  );
}