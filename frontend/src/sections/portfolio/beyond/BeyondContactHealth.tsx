import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/ui/ErrorState";
import { fetchHealth } from "@/services/healthApi";
import styles from "./BeyondContactHealth.module.css";

export function BeyondContactHealth() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    enabled: import.meta.env.DEV,
  });

  if (!import.meta.env.DEV) return null;

  return (
    <div className={styles.healthBlock} aria-live="polite">
      <p className={`type-technical ${styles.line}`} data-testid="backend-health">
        <span className={styles.prompt}>$</span> api-health --status{" "}
        {health.isPending && <span className={styles.muted}>checking…</span>}
        {health.isSuccess && <span className={styles.ok}>{health.data.status}</span>}
        {health.isError && <span className={styles.warn}>unavailable</span>}
      </p>
      {health.isError ? (
        <ErrorState
          title="API unavailable"
          message={health.error.message}
          onRetry={() => void health.refetch()}
        />
      ) : null}
    </div>
  );
}