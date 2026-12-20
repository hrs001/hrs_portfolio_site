import styles from "./AcademicPerformance.module.css";

type AcademicPerformanceProps = {
  cgpa: string;
};

export function AcademicPerformance({ cgpa }: AcademicPerformanceProps) {
  return (
    <p className={styles.metric}>
      <span className={styles.label}>CGPA</span>
      <span className={styles.value}>{cgpa}</span>
    </p>
  );
}