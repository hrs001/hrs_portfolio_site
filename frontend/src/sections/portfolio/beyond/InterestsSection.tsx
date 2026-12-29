import type { InterestItem } from "@/types/beyond";
import { sortByOrder } from "@/utils/beyondDock";
import styles from "./BeyondDock.module.css";
import { InterestIcon } from "./InterestIcon";

type InterestsSectionProps = {
  items: InterestItem[];
  labelledBy: string;
};

export function InterestsSection({ items, labelledBy }: InterestsSectionProps) {
  if (items.length === 0) return null;

  return (
    <ul className={`${styles.group} ${styles.interestsGroup}`} aria-labelledby={labelledBy}>
      {sortByOrder(items).map((item, index) => (
        <li key={`${item.interest_id}-${index}`} className={`${styles.item} ${styles.interest}`}>
          <span className={styles.slot}>
            <span className={styles.icon}>
              <InterestIcon name={item.icon} title={item.title} />
            </span>
          </span>
          <span className={styles.label}>{item.title}</span>
        </li>
      ))}
    </ul>
  );
}
