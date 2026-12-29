import type { InspirationItem, InterestItem } from "@/types/beyond";
import styles from "./BeyondDock.module.css";
import { InterestsSection } from "./InterestsSection";
import { ReadingInspirationSection } from "./ReadingInspirationSection";

type BeyondDockProps = {
  interests: InterestItem[];
  inspiration: InspirationItem[];
};

export function BeyondDock({ interests, inspiration }: BeyondDockProps) {
  if (interests.length === 0 && inspiration.length === 0) return null;

  const showDivider = interests.length > 0 && inspiration.length > 0;

  return (
    <div className={styles.dock}>
      <div
        className={styles.layout}
        data-areas={showDivider ? "both" : interests.length > 0 ? "interests" : "reading"}
      >
        {interests.length > 0 ? (
          <section className={`${styles.area} ${styles.interestsArea}`} aria-labelledby="beyond-interests-label">
            <p className={styles.categoryLabel} id="beyond-interests-label">
              Interests
            </p>
            <InterestsSection items={interests} labelledBy="beyond-interests-label" />
          </section>
        ) : null}
        {showDivider ? <span className={styles.divider} aria-hidden /> : null}
        {inspiration.length > 0 ? (
          <section className={`${styles.area} ${styles.readingArea}`} aria-labelledby="beyond-reading-label">
            <p
              className={`${styles.categoryLabel} ${styles.readingLabel}`}
              id="beyond-reading-label"
              aria-label="Reading & Inspiration"
            >
              <span aria-hidden="true">Reading &amp;</span>
              <span aria-hidden="true">Inspiration</span>
            </p>
            <ReadingInspirationSection items={inspiration} labelledBy="beyond-reading-label" />
          </section>
        ) : null}
      </div>
    </div>
  );
}
