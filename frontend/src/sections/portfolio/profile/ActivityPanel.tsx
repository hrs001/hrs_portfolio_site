import type { ProfileActivityItem } from "@/types/profile";
import { renderActivityDetail } from "./activityDetailNumerics";
import styles from "./ActivityPanel.module.css";

type ActivityPanelProps = {
  title: string;
  items: ProfileActivityItem[];
};

export function ActivityPanel({ title, items }: ActivityPanelProps) {
  const headingId = `activity-${title.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.title}>
        {title}
      </h3>
      {items.length === 0 ? (
        <p className={styles.empty}>No entries published yet.</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.item}>
              {item.title ? <p className={styles.itemTitle}>{item.title}</p> : null}
              {item.detail ? (
                <p className={styles.itemDetail}>
                  {renderActivityDetail(item.detail, styles.detailMetric)}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
