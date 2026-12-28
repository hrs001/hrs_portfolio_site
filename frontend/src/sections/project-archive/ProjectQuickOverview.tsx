import { Badge } from "@/components/ui/Badge";
import type { ProjectPublic } from "@/types/project";
import { normalizeTechnologyTag } from "@/utils/projectArchiveFilters";
import styles from "./ProjectQuickOverview.module.css";

type ProjectQuickOverviewProps = {
  project: ProjectPublic;
};

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function nonEmptyStrings(items: string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item.length > 0);
}

type OverviewSectionProps = {
  id: string;
  label: string;
  children: React.ReactNode;
};

function OverviewSection({ id, label, children }: OverviewSectionProps) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h3 id={id} className={`type-label ${styles.sectionLabel}`}>
        {label}
      </h3>
      {children}
    </section>
  );
}

function CompactList({ items, labelledBy }: { items: string[]; labelledBy: string }) {
  return (
    <ul className={`type-body ${styles.list}`} aria-labelledby={labelledBy}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function ProjectQuickOverview({ project }: ProjectQuickOverviewProps) {
  const objectives = nonEmptyStrings(project.objectives);
  const keyFeatures = nonEmptyStrings(project.key_features);
  const outcomes = nonEmptyStrings(project.outcomes);
  const technologies = Array.from(
    new Set(project.technologies.map(normalizeTechnologyTag).filter(Boolean)),
  );

  const hasGithub = hasText(project.github_url);
  const hasDemo = hasText(project.demo_url);

  return (
    <article className={styles.container} aria-labelledby="quick-overview-title">
      <header className={styles.titleBlock}>
        <h2 id="quick-overview-title" className={`type-heading ${styles.title}`}>
          {project.title}
        </h2>
      </header>

      {hasText(project.short_description) ? (
        <OverviewSection id="quick-overview-short-summary" label="Short summary">
          <p className={`type-body ${styles.bodyText}`}>{project.short_description}</p>
        </OverviewSection>
      ) : null}

      {hasText(project.overview) ? (
        <OverviewSection id="quick-overview-overview" label="Project overview">
          <p className={`type-body ${styles.bodyText}`}>{project.overview}</p>
        </OverviewSection>
      ) : null}

      {objectives.length > 0 ? (
        <OverviewSection id="quick-overview-objectives" label="Objectives">
          <CompactList items={objectives} labelledBy="quick-overview-objectives" />
        </OverviewSection>
      ) : null}

      {technologies.length > 0 ? (
        <OverviewSection id="quick-overview-technologies" label="Technology stack">
          <ul className={styles.techList} aria-label="Technologies">
            {technologies.map((tech) => (
              <li key={tech}>
                <Badge accent="default" className={styles.techTag}>
                  {tech}
                </Badge>
              </li>
            ))}
          </ul>
        </OverviewSection>
      ) : null}

      {keyFeatures.length > 0 ? (
        <OverviewSection id="quick-overview-features" label="Key features / implementation highlights">
          <CompactList items={keyFeatures} labelledBy="quick-overview-features" />
        </OverviewSection>
      ) : null}

      {outcomes.length > 0 ? (
        <OverviewSection id="quick-overview-outcomes" label="Outcomes / measurable impact">
          <CompactList items={outcomes} labelledBy="quick-overview-outcomes" />
        </OverviewSection>
      ) : null}

      <OverviewSection id="quick-overview-links" label="GitHub & live demo">
        <div className={styles.linkRow}>
          {hasGithub ? (
            <a
              className={`type-link ${styles.link}`}
              href={project.github_url!}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
              <span className={styles.srHint}> (opens in new tab)</span>
            </a>
          ) : null}
          {hasDemo ? (
            <a
              className={`type-link ${styles.link}`}
              href={project.demo_url!}
              target="_blank"
              rel="noopener noreferrer"
            >
              Live demo
              <span className={styles.srHint}> (opens in new tab)</span>
            </a>
          ) : (
            <span className={`type-body ${styles.comingSoon}`} role="status">
              Live demo — Coming Soon
            </span>
          )}
        </div>
      </OverviewSection>
    </article>
  );
}