import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import type { ProjectSummary } from "@/types/project";
import { projectArchiveUrl } from "@/utils/projectArchiveUrl";
import styles from "./AssociatedProjectPreview.module.css";

type AssociatedProjectPreviewProps = {
  project: ProjectSummary;
};

export function AssociatedProjectPreview({ project }: AssociatedProjectPreviewProps) {
  const href = projectArchiveUrl(project.project_id);

  return (
    <Link
      to={href}
      state={{ projectId: project.project_id }}
      className={styles.preview}
    >
      <span className={styles.name}>{project.title}</span>
      <span className={styles.description}>{project.short_description}</span>
      {project.technologies.length > 0 ? (
        <span className={styles.tags}>
          {project.technologies.map((tech) => (
            <Badge key={tech} accent="projects">
              {tech}
            </Badge>
          ))}
        </span>
      ) : null}
    </Link>
  );
}