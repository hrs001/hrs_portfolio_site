import { Container } from "@/components/layout/Container";
import { BEYOND_SECTION_ID } from "@/config/beyond";
import { useBeyondContent } from "@/hooks/useBeyondContent";
import { resolveBeyondExperienceBackground } from "@/utils/beyondExperienceBackground";
import { isContentCacheNotReady } from "@/utils/cmsQuery";
import { CmsSectionLoading } from "@/components/cms/CmsSectionLoading";
import { ErrorState } from "@/components/ui/ErrorState";
import { BeyondDock } from "./beyond/BeyondDock";
import { PhilosophySection } from "./beyond/PhilosophySection";
import styles from "./BeyondProfessionalWorkSection.module.css";

export function BeyondProfessionalWorkSection() {
  const beyond = useBeyondContent();

  if (beyond.isPending && !beyond.data) {
    return <CmsSectionLoading />;
  }

  if (beyond.isError) {
    return (
      <section id={BEYOND_SECTION_ID} className={styles.section}>
        <Container width="wide">
          <ErrorState
            title={
              isContentCacheNotReady(beyond.error)
                ? "Beyond content is loading"
                : "Unable to load Beyond content"
            }
            message={
              beyond.error instanceof Error
                ? beyond.error.message
                : "Please try again shortly."
            }
            onRetry={() => void beyond.refetch()}
          />
        </Container>
      </section>
    );
  }

  const data = beyond.data;
  if (!data) {
    return null;
  }

  const experienceBackground = resolveBeyondExperienceBackground(data.experience_background);
  const hasPhotoBackground = Boolean(experienceBackground.url);

  return (
    <section
      id={BEYOND_SECTION_ID}
      className={styles.section}
      aria-labelledby="beyond-page-label"
    >
      <div
        className={`${styles.experienceArea} ${!hasPhotoBackground ? styles.experienceAreaPlain : ""}`}
      >
        {experienceBackground.url ? (
          <img
            className={styles.experiencePhoto}
            src={experienceBackground.url}
            alt={experienceBackground.alt}
            decoding="async"
          />
        ) : null}
        <div className={styles.scrim} aria-hidden />
        <Container width="wide" className={styles.experienceContainer}>
          <header className={`type-section-intro ${styles.sectionHeader}`}>
            <p className="type-label type-label--beyond">Beyond</p>
            <h2 id="beyond-page-label" className="type-heading">
              Beyond Professional Work
            </h2>
          </header>

          <PhilosophySection items={data.philosophy} />
          <div className={styles.dockSlot}>
            <BeyondDock interests={data.interests} inspiration={data.inspiration} />
          </div>
        </Container>
      </div>
    </section>
  );
}
