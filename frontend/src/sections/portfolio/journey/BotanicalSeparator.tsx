import styles from "./BotanicalSeparator.module.css";

type BotanicalSeparatorProps = {
  variant?: "default" | "academic";
};

export function BotanicalSeparator({ variant = "default" }: BotanicalSeparatorProps) {
  return (
    <div
      className={`${styles.separator} ${variant === "academic" ? styles.academic : ""}`}
      role="presentation"
    >
      <span className={styles.leaf} aria-hidden />
    </div>
  );
}