import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./ErrorState.module.css";

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
  children?: ReactNode;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  children,
}: ErrorStateProps) {
  return (
    <div className={styles.root} role="alert">
      <h2 className={`type-heading ${styles.title}`}>{title}</h2>
      <p className={`type-body ${styles.message}`}>{message}</p>
      <div className={styles.actions}>
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
        {children}
      </div>
    </div>
  );
}