import type { TechnicalSkill } from "@/types/journey";
import { SkillTag } from "./SkillTag";
import styles from "./TechnicalExpertise.module.css";

type TechnicalExpertiseProps = {
  skills: TechnicalSkill[];
};

export function TechnicalExpertise({ skills }: TechnicalExpertiseProps) {
  if (skills.length === 0) return null;

  return (
    <div className={styles.collection} role="list">
      {skills.map((skill) => (
        <span key={skill.id} role="listitem">
          <SkillTag label={skill.name} />
        </span>
      ))}
    </div>
  );
}