import type { InterestItem } from "@/types/beyond";
import { CoverImage } from "./CoverImage";
import { InterestIcon } from "./InterestIcon";
import styles from "./InterestsSection.module.css";

const layoutClass: Record<InterestItem["layout_variant"], string> = {
  default: styles.tileDefault,
  wide: styles.tileWide,
  tall: styles.tileTall,
  feature: styles.tileFeature,
};

type InterestsSectionProps = {
  items: InterestItem[];
};

export function InterestsSection({ items }: InterestsSectionProps) {
  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="interests-heading">
      <h3 id="interests-heading" className="type-heading">
        Interests &amp; Hobbies
      </h3>
      <ul className={styles.board}>
        {items.map((item) => (
          <li
            key={item.interest_id}
            className={`${styles.tile} ${layoutClass[item.layout_variant]}`}
          >
            <div className={styles.visual}>
              <CoverImage
                src={item.image_url}
                alt={item.image_alt?.trim() || `${item.title} thumbnail`}
                className={styles.cover}
              />
              <span className={styles.iconBadge}>
                <InterestIcon name={item.icon} size={16} />
              </span>
            </div>
            <div className={styles.copy}>
              <p className={`type-heading ${styles.title}`}>{item.title}</p>
              <p className={styles.description}>{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}