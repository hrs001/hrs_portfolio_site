import styles from "./JourneyColumnHeading.module.css";

type JourneyColumnHeadingProps = {
  id: string;
  label: string;
  introSrOnly?: string | null;
};

export function JourneyColumnHeading({ id, label, introSrOnly }: JourneyColumnHeadingProps) {
  return (
    <header className={`journey-column-header ${styles.header}`}>
      <h3 id={id} className={`type-label ${styles.label}`}>
        {label}
      </h3>
      {introSrOnly ? <p className="sr-only type-body">{introSrOnly}</p> : null}
    </header>
  );
}