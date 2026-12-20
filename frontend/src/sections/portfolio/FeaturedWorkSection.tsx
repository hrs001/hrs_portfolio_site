import { Container } from "@/components/layout/Container";
import { ProjectDataPreviewNotice } from "@/components/shared/ProjectDataPreviewNotice";
import type { FeaturedWorkContent } from "@/types/work";
import { FEATURED_WORK_SECTION_ID } from "@/config/hero";
import { useResolvedProjectList } from "@/hooks/useProjects";
import { AchievementList } from "./featured-work/AchievementList";
import { CertificationList } from "./featured-work/CertificationList";
import { FeaturedProjects } from "./featured-work/FeaturedProjects";
import { FeaturedWorkIntro } from "./featured-work/FeaturedWorkIntro";
import { ResponsibilityTimeline } from "./featured-work/ResponsibilityTimeline";
import styles from "./FeaturedWorkSection.module.css";

export type FeaturedWorkSectionProps = {
  content: FeaturedWorkContent;
};

export function FeaturedWorkSection({ content }: FeaturedWorkSectionProps) {
  const { projects, query, isPreviewFallback } = useResolvedProjectList("featured");

  return (
    <section
      id={FEATURED_WORK_SECTION_ID}
      className={styles.section}
      aria-labelledby="featured-work-intro-heading"
    >
      <div className={styles.inner}>
        <Container width="wide">
          <FeaturedWorkIntro content={content.intro} />

          {isPreviewFallback ? (
            <ProjectDataPreviewNotice onRetry={() => void query.refetch()} />
          ) : null}

          <FeaturedProjects projects={projects} isLoading={query.isPending && !query.isSuccess} />

          <div className={styles.lower}>
            <div className={styles.achievementsColumn}>
              <AchievementList achievements={content.achievements} />
            </div>
            <div className={styles.sideColumn}>
              <ResponsibilityTimeline positions={content.positions} />
              <CertificationList certifications={content.certifications} />
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}