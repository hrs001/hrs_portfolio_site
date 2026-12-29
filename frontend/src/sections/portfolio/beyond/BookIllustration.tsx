import styles from "./BeyondDock.module.css";

/** One shared book icon used for every reading entry. */
export function BookIllustration() {
  return (
    <svg className={styles.book} viewBox="0 0 28 40" aria-hidden focusable="false">
      <rect className={styles.bookSpine} x="0" y="0" width="28" height="40" rx="2.5" />
      <rect className={styles.bookCover} x="3.5" y="0" width="24.5" height="40" rx="2" />
      <rect className={styles.bookPages} x="25.5" y="2.5" width="2.5" height="35" rx="0.6" />
      <rect className={styles.bookDetail} x="8" y="7" width="13" height="2" rx="1" opacity="0.9" />
      <rect className={styles.bookDetail} x="9.5" y="11.5" width="10" height="1.5" rx="0.75" opacity="0.65" />
      <path className={styles.bookDetail} d="M14.5 20.5l3.2 3.2-3.2 3.2-3.2-3.2z" opacity="0.85" />
    </svg>
  );
}
