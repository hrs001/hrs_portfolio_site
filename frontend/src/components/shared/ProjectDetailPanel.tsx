import { Badge } from "@/components/ui/Badge";
import type { ProjectDetail } from "@/types/project";
import styles from "./ProjectDetailPanel.module.css";

type ProjectDetailPanelProps = {
  project: ProjectDetail;
};

export function ProjectDetailPanel({ project }: ProjectDetailPanelProps) {
  return (
    <article className={styles.panel}>
      <p className={styles.summary}>{project.overview}</p>
      {project.problem_statement ? (
        <section aria-labelledby="project-problem-heading">
          <h3 id="project-problem-heading" className={styles.subheading}>
            Problem
          </h3>
          <p className={styles.body}>{project.problem_statement}</p>
        </section>
      ) : null}
      {project.technologies.length > 0 ? (
        <div className={styles.tags}>
          {project.technologies.map((tech) => (
            <Badge key={tech} accent="projects">
              {tech}
            </Badge>
          ))}
        </div>
      ) : null}
    </article>
  );
}