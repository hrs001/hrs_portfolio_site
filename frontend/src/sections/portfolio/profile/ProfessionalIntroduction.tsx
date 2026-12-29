import type { ProfileIntroductionContent } from "@/types/profile";
import styles from "./ProfessionalIntroduction.module.css";

type ProfessionalIntroductionProps = {
  content: ProfileIntroductionContent;
};

function splitProfileParagraphs(value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return [];
  const blocks = trimmed.includes("\n\n")
    ? trimmed.split(/\n\s*\n/)
    : trimmed.split(/\n/);
  return blocks.map((block) => block.replace(/\s+/g, " ").trim()).filter(Boolean);
}

export function ProfessionalIntroduction({ content }: ProfessionalIntroductionProps) {
  const headline = content.headline.trim();
  const introduction = content.introduction.trim();
  const paragraphs = splitProfileParagraphs(content.profileContent);

  return (
    <div className={styles.story}>
      <header className={styles.intro}>
        <p className="type-label type-label--profile">Profile</p>
        {headline ? (
          <h2 id="profile-overview-label" className={`type-h2 ${styles.headline}`}>
            {headline}
          </h2>
        ) : (
          <h2 id="profile-overview-label" className={`type-h2 ${styles.headline}`}>
            Profile
          </h2>
        )}
        {introduction ? <p className={styles.lead}>{introduction}</p> : null}
      </header>

      {paragraphs.length > 0 ? (
        <div className={styles.body}>
          {paragraphs.map((paragraph, index) => (
            <p key={`${index}-${paragraph.slice(0, 24)}`} className={styles.paragraph}>
              {paragraph}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
