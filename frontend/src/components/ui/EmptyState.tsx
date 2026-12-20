import type { ReactNode } from "react";
import emptyIllustration from "@/assets/illustrations/empty-geometric.svg";
import styles from "./EmptyState.module.css";

type EmptyStateProps = {
  title: string;
  message: string;
  action?: ReactNode;
};

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className={styles.root} role="status">
      <img src={emptyIllustration} alt="" className={styles.illustration} />
      <h2 className={`type-heading ${styles.title}`}>{title}</h2>
      <p className={`type-body ${styles.message}`}>{message}</p>
      {action}
    </div>
  );
}