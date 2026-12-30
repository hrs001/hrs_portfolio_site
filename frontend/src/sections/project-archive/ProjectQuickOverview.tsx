import {
  ArrowLeft,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  LineChart,
  Lightbulb,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ProjectPublic } from "@/types/project";
import { normalizeTechnologyTag } from "@/utils/projectArchiveFilters";
import { parseOutcomeLines } from "@/utils/projectOutcomeDisplay";
import styles from "./ProjectQuickOverview.module.css";

type ProjectQuickOverviewProps = {
  project: ProjectPublic;
  /** @deprecated Not part of the nine CMS sections; ignored by editorial layout. */
  contributionBullets?: string[];
  onBackToProjects?: () => void;
};

const FEATURE_ICONS: LucideIcon[] = [Layers, Code2, Cpu, Zap, Database, LineChart];

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function nonEmptyStrings(items: string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item.length > 0);
}

type EditorialSectionProps = {
  id: string;
  title: string;
  children: ReactNode;
};

function EditorialSection({ id, title, children }: EditorialSectionProps) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionGrid}>
        <div className={styles.headingCol}>
          <span className={styles.accentRule} aria-hidden />
          <h2 id={id} className={styles.sectionHeading}>
            {title}
          </h2>
        </div>
        <div className={styles.bodyCol}>{children}</div>
      </div>
    </section>
  );
}

function highlightFactualValues(text: string): ReactNode[] {
  const parts = text.split(
    /(\b\d{4}\b|\b\d+(?:\.\d+)?%|\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b|\b\d+(?:\.\d+)?\b)/g,
  );
  return parts.map((part, index) => {
    if (/^\d{4}$/.test(part) || /%/.test(part) || /^\d/.test(part)) {
      return (
        <span key={`${part}-${index}`} className={styles.factEmphasis}>
          {part}
        </span>
      );
    }
    return part;
  });
}

type ProjectLink = {
  label: string;
  href: string;
  primary?: boolean;
};

function projectLinks(project: ProjectPublic): ProjectLink[] {
  const links: ProjectLink[] = [];
  if (hasText(project.github_url)) {
    links.push({ label: "GitHub", href: project.github_url.trim(), primary: true });
  }
  if (hasText(project.demo_url)) {
    links.push({
      label: "Live demo",
      href: project.demo_url.trim(),
      primary: !hasText(project.github_url),
    });
  }
  return links;
}

export function ProjectQuickOverview({
  project,
  onBackToProjects,
}: ProjectQuickOverviewProps) {
  const categories = nonEmptyStrings(project.categories);
  const objectives = nonEmptyStrings(project.objectives);
  const keyFeatures = nonEmptyStrings(project.key_features);
  const outcomes = parseOutcomeLines(nonEmptyStrings(project.outcomes));
  const technologies = Array.from(
    new Set(project.technologies.map(normalizeTechnologyTag).filter(Boolean)),
  );

  const overviewText = hasText(project.overview) ? project.overview.trim() : null;
  const shortText = hasText(project.short_description) ? project.short_description.trim() : null;
  const links = projectLinks(project);
  const hasThumbnail = hasText(project.thumbnail_url);

  const showShortInHero =
    shortText !== null && (overviewText === null || shortText !== overviewText);

  return (
    <article className={styles.root} aria-labelledby="project-detail-title">
      <header className={styles.hero}>
        <div className={styles.heroContent}>
          {onBackToProjects ? (
            <button type="button" className={styles.backLink} onClick={onBackToProjects}>
              <ArrowLeft size={16} aria-hidden />
              <span>Back to projects</span>
            </button>
          ) : null}

          {categories.length > 0 ? (
            <p className={styles.categories}>
              {categories.map((category) => (
                <span key={category} className={styles.category}>
                  {category}
                </span>
              ))}
            </p>
          ) : null}

          <h1 id="project-detail-title" className={styles.heroTitle}>
            {project.title}
          </h1>

          {project.year != null ? (
            <p className={styles.heroYear}>{project.year}</p>
          ) : null}

          {showShortInHero ? (
            <p className={styles.heroSummary}>{shortText}</p>
          ) : null}
        </div>

        <div
          className={hasThumbnail ? styles.heroVisual : styles.heroVisualPlaceholder}
          aria-hidden
          style={
            hasThumbnail
              ? { backgroundImage: `url(${project.thumbnail_url})` }
              : undefined
          }
        />
      </header>

      <div className={styles.content}>
        {overviewText ? (
          <EditorialSection id="project-overview" title="Project overview">
            <p className={styles.prose}>{highlightFactualValues(overviewText)}</p>
          </EditorialSection>
        ) : null}

        {hasText(project.problem_statement) ? (
          <EditorialSection id="project-problem" title="Problem statement">
            <div className={styles.problemCallout}>
              <Lightbulb size={18} className={styles.problemIcon} aria-hidden />
              <p className={styles.problemText}>{project.problem_statement.trim()}</p>
            </div>
          </EditorialSection>
        ) : null}

        {objectives.length > 0 ? (
          <EditorialSection id="project-objectives" title="Objectives">
            <ul className={styles.objectiveGrid}>
              {objectives.map((objective, index) => (
                <li key={objective} className={styles.objectiveCard}>
                  <span className={styles.objectiveIndex}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className={styles.objectiveText}>{objective}</p>
                </li>
              ))}
            </ul>
          </EditorialSection>
        ) : null}

        {technologies.length > 0 ? (
          <EditorialSection id="project-technologies" title="Skills & technologies">
            <ul className={styles.techPills} aria-label="Skills and technologies">
              {technologies.map((tech) => (
                <li key={tech}>
                  <span className={styles.techPill}>{tech}</span>
                </li>
              ))}
            </ul>
          </EditorialSection>
        ) : null}

        {keyFeatures.length > 0 ? (
          <EditorialSection id="project-features" title="Implementation highlights">
            <ul className={styles.featureGrid}>
              {keyFeatures.map((feature, index) => {
                const Icon = FEATURE_ICONS[index % FEATURE_ICONS.length]!;
                return (
                  <li key={feature} className={styles.featureCard}>
                    <Icon size={18} className={styles.featureIcon} aria-hidden />
                    <p className={styles.featureText}>{feature}</p>
                  </li>
                );
              })}
            </ul>
          </EditorialSection>
        ) : null}

        {outcomes.length > 0 ? (
          <EditorialSection id="project-outcomes" title="Outcomes & impact">
            <ul className={styles.outcomeGrid}>
              {outcomes.map((outcome, index) => {
                if (outcome.kind === "qualitative") {
                  return (
                    <li key={`${outcome.text}-${index}`} className={styles.achievementCard}>
                      <p className={styles.achievementText}>{outcome.text}</p>
                    </li>
                  );
                }
                const cardClass = outcome.highlight
                  ? `${styles.metricCard} ${styles.metricCardHighlight}`
                  : styles.metricCard;
                return (
                  <li key={`${outcome.value}-${outcome.label}-${index}`} className={cardClass}>
                    <p className={styles.metricValue}>{outcome.value}</p>
                    {outcome.label ? (
                      <p className={styles.metricLabel}>{outcome.label}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </EditorialSection>
        ) : null}

        {links.length > 0 ? (
          <EditorialSection id="project-links" title="Project links">
            <div className={styles.linkRow}>
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={link.primary ? styles.linkPrimary : styles.linkSecondary}
                >
                  <span>{link.label}</span>
                  <ExternalLink size={16} aria-hidden />
                  <span className="sr-only"> (opens in new tab)</span>
                </a>
              ))}
            </div>
          </EditorialSection>
        ) : null}
      </div>
    </article>
  );
}