import type { JourneySectionIntroContent } from "@/types/journey";
import styles from "./JourneySectionIntro.module.css";

type JourneySectionIntroProps = {
  content: JourneySectionIntroContent;
  columnLabel: string;
  labelledBy: string;
};

export function JourneySectionIntro({
  content,
  columnLabel,
  labelledBy,
}: JourneySectionIntroProps) {
  return (
    <header className={styles.intro}>
      <h3 id={labelledBy} className="type-heading">
        {columnLabel}
      </h3>
      {content.introduction ? (
        <p className="sr-only type-body">{content.introduction}</p>
      ) : null}
    </header>
  );
}