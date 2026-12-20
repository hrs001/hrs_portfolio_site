import styles from "./SkillTag.module.css";

type SkillTagProps = {
  label: string;
};

export function SkillTag({ label }: SkillTagProps) {
  return <span className={styles.tag}>{label}</span>;
}