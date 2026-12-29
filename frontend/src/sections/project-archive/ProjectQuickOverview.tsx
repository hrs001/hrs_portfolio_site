import { Badge } from "@/components/ui/Badge";
import type { ProjectPublic } from "@/types/project";
import { normalizeTechnologyTag } from "@/utils/projectArchiveFilters";
import styles from "./ProjectQuickOverview.module.css";

type ProjectQuickOverviewProps = {
  project: ProjectPublic;
  contributionBullets?: string[];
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

export function ProjectQuickOverview({
  project,
  contributionBullets = [],
}: ProjectQuickOverviewProps) {
  const categories = nonEmptyStrings(project.categories);
  const objectives = nonEmptyStrings(project.objectives);
  const keyFeatures = nonEmptyStrings(project.key_features);
  const outcomes = nonEmptyStrings(project.outcomes);
  const contributions = nonEmptyStrings(contributionBullets);
  const technologies = Array.from(
    new Set(project.technologies.map(normalizeTechnologyTag).filter(Boolean)),
  );

  const overviewText = hasText(project.overview) ? project.overview.trim() : null;
  const shortText = hasText(project.short_description) ? project.short_description.trim() : null;
  const showShortSummary =
    shortText !== null && (overviewText === null || shortText !== overviewText);

  const hasGithub = hasText(project.github_url);
  const hasDemo = hasText(project.demo_url);
  const showLinks = hasGithub || hasDemo;
  const showMeta = categories.length > 0 || project.year != null;

  return (
    <article className={styles.container} aria-labelledby="quick-overview-title">
      <header className={styles.titleBlock}>
        <h2 id="quick-overview-title" className={`type-heading ${styles.title}`}>
          {project.title}
        </h2>
        {showMeta ? (
          <div className={styles.metaRow}>
            {categories.length > 0 ? (
              <p className={styles.metaCategories}>
                {categories.map((category) => (
                  <span key={category} className={styles.metaCategory}>
                    {category}
                  </span>
                ))}
              </p>
            ) : null}
            {project.year != null ? (
              <span className={styles.metaYear}>{project.year}</span>
            ) : null}
          </div>
        ) : null}
      </header>

      {showShortSummary ? (
        <OverviewSection id="quick-overview-short-summary" label="Short summary">
          <p className={`type-body ${styles.bodyText}`}>{shortText}</p>
        </OverviewSection>
      ) : null}

      {overviewText ? (
        <OverviewSection id="quick-overview-overview" label="Project overview">
          <p className={`type-body ${styles.bodyText}`}>{overviewText}</p>
        </OverviewSection>
      ) : null}

      {hasText(project.problem_statement) ? (
        <OverviewSection id="quick-overview-problem" label="Problem statement">
          <p className={`type-body ${styles.bodyText}`}>{project.problem_statement}</p>
        </OverviewSection>
      ) : null}

      {objectives.length > 0 ? (
        <OverviewSection id="quick-overview-objectives" label="Objectives">
          <CompactList items={objectives} labelledBy="quick-overview-objectives" />
        </OverviewSection>
      ) : null}

      {technologies.length > 0 ? (
        <OverviewSection id="quick-overview-technologies" label="Skills & technologies">
          <ul className={styles.techList} aria-label="Skills and technologies">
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

      {contributions.length > 0 ? (
        <OverviewSection id="quick-overview-contributions" label="Personal contribution">
          <CompactList items={contributions} labelledBy="quick-overview-contributions" />
        </OverviewSection>
      ) : null}

      {outcomes.length > 0 ? (
        <OverviewSection id="quick-overview-outcomes" label="Outcomes / measurable impact">
          <CompactList items={outcomes} labelledBy="quick-overview-outcomes" />
        </OverviewSection>
      ) : null}

      {showLinks ? (
        <OverviewSection id="quick-overview-links" label="Project links">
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
            ) : null}
          </div>
        </OverviewSection>
      ) : null}
    </article>
  );
}