import type { ProfileActivityItem } from "@/types/profile";
import styles from "./ActivityPanel.module.css";

type ActivityPanelProps = {
  title: string;
  items: ProfileActivityItem[];
};

export function ActivityPanel({ title, items }: ActivityPanelProps) {
  return (
    <section className={styles.panel} aria-labelledby={`activity-${title.replace(/\s+/g, "-").toLowerCase()}`}>
      <h3
        id={`activity-${title.replace(/\s+/g, "-").toLowerCase()}`}
        className={`type-heading ${styles.title}`}
      >
        {title}
      </h3>
      {items.length === 0 ? (
        <p className={styles.empty}>—</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id}>
              <p className={styles.itemTitle}>{item.title}</p>
              {item.detail ? <p className={styles.itemDetail}>{item.detail}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}