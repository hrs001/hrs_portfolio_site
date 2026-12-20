import styles from "./ProjectDataPreviewNotice.module.css";

type ProjectDataPreviewNoticeProps = {
  onRetry?: () => void;
  detail?: string;
};

export function ProjectDataPreviewNotice({ onRetry, detail }: ProjectDataPreviewNoticeProps) {
  return (
    <div className={styles.wrap} role="status">
      <p className={styles.notice}>
        Could not reach the project API. Showing local preview data.{" "}
      {onRetry ? (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Retry
        </button>
      ) : null}
      </p>
      {detail ? <p className={styles.detail}>{detail}</p> : null}
    </div>
  );
}