import type { ReactNode } from "react";
import styles from "./InlineMetaRow.module.css";

type InlineMetaRowProps = {
  primary: ReactNode;
  secondary: ReactNode;
  primaryClassName?: string;
  secondaryClassName?: string;
};

export function InlineMetaRow({
  primary,
  secondary,
  primaryClassName,
  secondaryClassName,
}: InlineMetaRowProps) {
  return (
    <div className={styles.row}>
      <div className={`${styles.primary} ${primaryClassName ?? ""}`.trim()}>{primary}</div>
      <div className={`${styles.secondary} ${secondaryClassName ?? ""}`.trim()}>{secondary}</div>
    </div>
  );
}