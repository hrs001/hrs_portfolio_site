import type { ProjectPublic } from "@/types/project";
import { cn } from "@/utils/cn";
import styles from "./FeaturedProjectCard.module.css";

type FeaturedProjectCardProps = {
  project: ProjectPublic;
  surface?: "projects" | "projects-alt";
};

export function FeaturedProjectCard({ project, surface = "projects" }: FeaturedProjectCardProps) {
  const hasGithub = Boolean(project.github_url?.trim());
  const hasDemo = Boolean(project.demo_url?.trim());

  return (
    <article
      className={cn(styles.card, surface === "projects-alt" ? styles.cardAlt : styles.cardSage)}
      aria-labelledby={`featured-${project.project_id}-title`}
    >
      <h3 id={`featured-${project.project_id}-title`} className={`type-heading ${styles.title}`}>
        {project.title}
      </h3>
      <p className={`type-body ${styles.description}`}>{project.short_description}</p>
      <div className={styles.actions}>
        {hasGithub ? (
          <a
            className={`type-link ${styles.actionLink}`}
            href={project.github_url!}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        ) : null}
        {hasDemo ? (
          <a
            className={`type-link ${styles.actionLink}`}
            href={project.demo_url!}
            target="_blank"
            rel="noopener noreferrer"
          >
            Live Demo
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        ) : (
          <span className={styles.comingSoon} role="status">
            Coming Soon
          </span>
        )}
      </div>
    </article>
  );
}