import type { JourneyAchievement } from "@/types/journey";

import { ProfessionalImpactMetrics } from "./ProfessionalImpactMetrics";
import styles from "./ProfessionalJourneyTimeline.module.css";

type ProfessionalExperienceContributionProps = {
  responsibilities: string[];
  achievements: JourneyAchievement[];
};

export function ProfessionalExperienceContribution({
  responsibilities,
  achievements,
}: ProfessionalExperienceContributionProps) {
  if (responsibilities.length === 0 && achievements.length === 0) {
    return null;
  }

  return (
    <li className={styles.contributionItem}>
      <div className={styles.projectBody}>
        {responsibilities.length > 0 ? (
          <ul className={styles.bulletList}>
            {responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
        <ProfessionalImpactMetrics achievements={achievements} />
      </div>
    </li>
  );
}