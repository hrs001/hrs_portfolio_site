import type { FeaturedWorkIntroContent } from "@/types/work";
import styles from "./FeaturedWorkIntro.module.css";

type FeaturedWorkIntroProps = {
  content: FeaturedWorkIntroContent;
};

export function FeaturedWorkIntro({ content }: FeaturedWorkIntroProps) {
  return (
    <header className={`type-section-intro ${styles.intro}`}>
      <p className="type-label type-label--work">Work</p>
      <h2 id="featured-work-intro-heading" className="type-heading">
        {content.title}
      </h2>
      {content.introduction ? (
        <p className="type-body type-section-lead">{content.introduction}</p>
      ) : null}
    </header>
  );
}