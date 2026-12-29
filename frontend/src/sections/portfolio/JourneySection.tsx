import { useMemo } from "react";
import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/components/ui/ErrorState";
import { isContentCacheNotReady } from "@/utils/cmsQuery";
import { JOURNEY_SECTION_ID } from "@/config/journey";
import { useResolvedProjectList } from "@/hooks/useProjects";
import type { JourneyContent } from "@/types/journey";
import { buildProjectMapById } from "@/utils/projectCatalog";
import { AcademicTimeline } from "./journey/AcademicTimeline";
import { JourneyColumnHeading } from "./journey/JourneyColumnHeading";
import { ProfessionalTimeline } from "./journey/ProfessionalTimeline";
import { TechnicalExpertise } from "./journey/TechnicalExpertise";
import styles from "./JourneySection.module.css";

export type JourneySectionProps = {
  content: JourneyContent;
};

export function JourneySection({ content }: JourneySectionProps) {
  const { projects, query, isLoadError } = useResolvedProjectList("archive");
  const projectsById = useMemo(() => buildProjectMapById(projects), [projects]);

  return (
    <section id={JOURNEY_SECTION_ID} className={styles.section} aria-labelledby="journey-page-label">
      <div className={styles.inner}>
        <Container width="wide">
          <header className={`type-section-intro ${styles.sectionHeader}`}>
            <p className="type-label type-label--journey">Journey</p>
            <h2 id="journey-page-label" className="type-heading">
              Professional &amp; Academic Journey
            </h2>
          </header>

          {isLoadError ? (
            <ErrorState
              title={
                isContentCacheNotReady(query.error)
                  ? "Project links are loading"
                  : "Unable to load project archive"
              }
              message={
                query.error instanceof Error ? query.error.message : "Please try again."
              }
              onRetry={() => void query.refetch()}
            />
          ) : null}

          <div className={styles.layout}>
            <div className={styles.leftColumn}>
              <JourneyColumnHeading
                id="journey-professional-label"
                label="Professional Experience"
                introSrOnly={content.professionalIntro.introduction}
              />
              <ProfessionalTimeline entries={content.experience} projectsById={projectsById} />
            </div>

            <div className={styles.rightColumn}>
              <div className={styles.academicBlock}>
                <JourneyColumnHeading
                  id="journey-academic-label"
                  label="Academic Journey"
                  introSrOnly={content.academicIntro.introduction}
                />
                <AcademicTimeline entries={content.education} />
              </div>
            </div>
          </div>

          {content.skillCategories.length > 0 && content.skills.length > 0 ? (
            <div className={styles.technicalBlock} id="journey-technical">
              <JourneyColumnHeading
                id="journey-technical-label"
                label={content.technicalIntro.title || "Technical Expertise"}
                introSrOnly={content.technicalIntro.introduction}
              />
              <TechnicalExpertise
                categories={content.skillCategories}
                skills={content.skills}
              />
            </div>
          ) : null}
        </Container>
      </div>
    </section>
  );
}