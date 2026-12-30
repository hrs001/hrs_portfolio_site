import { renderActivityDetail } from "@/sections/portfolio/profile/activityDetailNumerics";
import styles from "./SkillTag.module.css";

type SkillTagProps = {
  label: string;
};

export function SkillTag({ label }: SkillTagProps) {
  const hasProgressPercent = /\d+(?:\.\d+)?%/.test(label);

  return (
    <span className={styles.tag}>
      {hasProgressPercent ? renderActivityDetail(label, styles.metric) : label}
    </span>
  );
}