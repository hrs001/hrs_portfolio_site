import type { ProfileIntroductionContent } from "@/types/profile";
import styles from "./ProfessionalIntroduction.module.css";

type ProfessionalIntroductionProps = {
  content: ProfileIntroductionContent;
};

export function ProfessionalIntroduction({ content }: ProfessionalIntroductionProps) {
  return (
    <div className={styles.column}>
      <div className={styles.editorial}>
        {content.headline ? <p className={`type-heading ${styles.headline}`}>{content.headline}</p> : null}
        {content.introduction ? <p className={styles.intro}>{content.introduction}</p> : null}
      </div>

      {content.professionalSummary ? (
        <article className={styles.panel} aria-labelledby="profile-summary-title">
          <h3 id="profile-summary-title" className="type-heading">
            Professional Summary
          </h3>
          <p className={styles.panelBody}>{content.professionalSummary}</p>
        </article>
      ) : null}

      {content.aboutMe ? (
        <article className={styles.panel} aria-labelledby="profile-about-title">
          <h3 id="profile-about-title" className="type-heading">
            About Me
          </h3>
          <p className={styles.panelBody}>{content.aboutMe}</p>
        </article>
      ) : null}
    </div>
  );
}