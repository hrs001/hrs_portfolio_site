import type { InspirationItem } from "@/types/beyond";
import { CoverImage } from "./CoverImage";
import styles from "./ReadingInspirationSection.module.css";

type ReadingInspirationSectionProps = {
  items: InspirationItem[];
};

export function ReadingInspirationSection({ items }: ReadingInspirationSectionProps) {
  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="inspiration-heading">
      <h3 id="inspiration-heading" className="type-heading">
        Reading &amp; Inspiration
      </h3>
      <ul className={styles.shelf}>
        {items.map((item) => {
          const cover = item.display_cover_url ?? item.cover_image_url;
          const coverAlt =
            item.cover_image_alt?.trim() ||
            (item.attribution
              ? `Cover for ${item.title} by ${item.attribution}`
              : `Visual for ${item.title}`);
          const inner = (
            <>
              <div className={styles.coverFrame}>
                <CoverImage
                  src={cover}
                  alt={coverAlt}
                  category={item.category}
                  className={styles.cover}
                />
              </div>
              <div className={styles.meta}>
                <p className={styles.category}>{item.category}</p>
                <p className={styles.titleRow}>
                  <span className={`type-heading ${styles.title}`}>{item.title}</span>
                  {item.attribution ? (
                    <span className={styles.attributionInline}>{item.attribution}</span>
                  ) : null}
                </p>
                {item.description ? <p className={styles.description}>{item.description}</p> : null}
                {item.reflection ? <p className={styles.reflection}>{item.reflection}</p> : null}
              </div>
            </>
          );

          return (
            <li key={item.id} className={styles.item}>
              {item.url ? (
                <a
                  className={styles.itemLink}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {inner}
                </a>
              ) : (
                <div className={styles.itemStatic}>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}