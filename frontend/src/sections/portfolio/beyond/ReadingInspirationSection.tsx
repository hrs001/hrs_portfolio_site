import type { InspirationItem } from "@/types/beyond";
import { bookAccessibleName, safeExternalUrl, sortByOrder } from "@/utils/beyondDock";
import styles from "./BeyondDock.module.css";
import { BookIllustration } from "./BookIllustration";

type ReadingInspirationSectionProps = {
  items: InspirationItem[];
  labelledBy: string;
};

export function ReadingInspirationSection({ items, labelledBy }: ReadingInspirationSectionProps) {
  const books = sortByOrder(items);
  if (books.length === 0) return null;

  return (
    <ul className={`${styles.group} ${styles.readingGroup}`} aria-labelledby={labelledBy}>
      {books.map((item, index) => {
        const href = safeExternalUrl(item.url);
        const name = bookAccessibleName(item.title, item.attribution);
        const inner = (
          <>
            <span className={styles.slot}>
              <BookIllustration />
            </span>
            <span className={styles.bookTitle}>{item.title}</span>
          </>
        );

        return (
          <li key={`${item.id}-${index}`} className={`${styles.item} ${styles.bookItem}`}>
            {href ? (
              <a
                className={styles.control}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name} (opens in new tab)`}
              >
                {inner}
              </a>
            ) : (
              <span className={styles.control} tabIndex={0} aria-label={name}>
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
