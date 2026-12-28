import type { ProfileIntroductionContent } from "@/types/profile";
import styles from "./ProfessionalIntroduction.module.css";

type ProfessionalIntroductionProps = {
  content: ProfileIntroductionContent;
};

function resolveCardHeadline(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  // Avoid repeating the section H2 ("Profile Overview") verbatim inside the middle card
  if (trimmed.toLowerCase() === "profile overview") {
    return "At a Glance";
  }
  return trimmed;
}

export function ProfessionalIntroduction({ content }: ProfessionalIntroductionProps) {
  const cardHeadline = resolveCardHeadline(content.headline);
  return (
    <div className={styles.column}>
      <div className={styles.editorial}>
        {cardHeadline ? <p className={`type-heading ${styles.headline}`}>{cardHeadline}</p> : null}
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