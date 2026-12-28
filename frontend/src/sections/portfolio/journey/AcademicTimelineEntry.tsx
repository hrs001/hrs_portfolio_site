import type { AcademicEntry } from "@/types/journey";
import { formatYearRange } from "@/utils/formatDateRange";
import { InlineMetaRow } from "./InlineMetaRow";
import styles from "./Timeline.module.css";
import courseworkStyles from "./AcademicTimelineEntry.module.css";

type AcademicTimelineEntryProps = {
  entry: AcademicEntry;
};

function formatAcademicScore(cgpa: string, degree: string): string {
  const trimmed = cgpa.trim();
  if (!trimmed) return "";
  if (/^(cgpa|gpa|percentage|score)\s*:/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.includes("%") || /\bclass\s+(x|xii|10|12)\b/i.test(degree)) {
    return `Percentage: ${trimmed}`;
  }
  return `CGPA: ${trimmed}`;
}

export function AcademicTimelineEntry({ entry }: AcademicTimelineEntryProps) {
  const duration = formatYearRange(entry.startDate, entry.endDate, entry.isPresent);
  const formattedScore = entry.cgpa ? formatAcademicScore(entry.cgpa, entry.degree) : "";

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
            formattedScore ? (
              <span className={`type-metadata ${courseworkStyles.cgpa}`}>{formattedScore}</span>
            ) : (
              <span className="sr-only">Qualification</span>
            )
          }
          secondaryClassName={formattedScore ? courseworkStyles.cgpaWrap : courseworkStyles.cgpaEmpty}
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