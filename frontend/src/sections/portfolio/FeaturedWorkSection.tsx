import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/components/ui/ErrorState";
import { isContentCacheNotReady } from "@/utils/cmsQuery";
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
  const { projects, query, isLoadError } = useResolvedProjectList("featured");

  return (
    <section
      id={FEATURED_WORK_SECTION_ID}
      className={styles.section}
      aria-labelledby="featured-work-intro-heading"
    >
      <div className={styles.inner}>
        <Container width="wide">
          <FeaturedWorkIntro content={content.intro} />

          {isLoadError ? (
            <ErrorState
              title={
                isContentCacheNotReady(query.error)
                  ? "Featured projects are loading"
                  : "Unable to load featured projects"
              }
              message={
                query.error instanceof Error ? query.error.message : "Please try again."
              }
              onRetry={() => void query.refetch()}
            />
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