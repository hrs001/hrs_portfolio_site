import { Link } from "react-router-dom";
import { HorizontalScroll } from "@/components/shared/HorizontalScroll";
import scrollStyles from "@/components/shared/HorizontalScroll.module.css";
import { cn } from "@/utils/cn";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ProjectPublic } from "@/types/project";
import { FeaturedProjectCard } from "./FeaturedProjectCard";
import styles from "./FeaturedProjects.module.css";

type FeaturedProjectsProps = {
  projects: ProjectPublic[];
  isLoading?: boolean;
};

export function FeaturedProjects({ projects, isLoading = false }: FeaturedProjectsProps) {
  return (
    <section
      className={styles.block}
      aria-labelledby="featured-projects-heading"
      aria-busy={isLoading || undefined}
    >
      <div className={styles.headingRow}>
        <h2 id="featured-projects-heading" className="type-heading">
          Featured Projects
        </h2>
        <Link to="/projects" className={`type-link ${styles.viewMore}`}>
          View More
        </Link>
      </div>

      {isLoading && projects.length === 0 ? (
        <div className={styles.loadingStrip} aria-hidden>
          <Skeleton variant="block" className={styles.loadingCard} />
          <Skeleton variant="block" className={styles.loadingCard} />
        </div>
      ) : null}

      {!isLoading && projects.length === 0 ? (
        <p className={styles.empty}>Featured projects will appear here when published.</p>
      ) : projects.length > 0 ? (
        <HorizontalScroll
          label="Featured projects"
          className={cn(scrollStyles.stripFlexible)}
        >
          {projects.map((project, index) => (
            <FeaturedProjectCard
              key={project.project_id}
              project={project}
              surface={index % 2 === 0 ? "projects" : "projects-alt"}
            />
          ))}
        </HorizontalScroll>
      ) : null}
    </section>
  );
}