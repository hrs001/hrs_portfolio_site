import { Container } from "@/components/layout/Container";
import { BEYOND_SECTION_ID, getBeyondExperienceBackgroundImage } from "@/config/beyond";
import { beyondContentFixture } from "@/fixtures/beyondContent.fixture";
import { useBeyondContent } from "@/hooks/useBeyondContent";
import { InterestsSection } from "./beyond/InterestsSection";
import { PhilosophySection } from "./beyond/PhilosophySection";
import { ReadingInspirationSection } from "./beyond/ReadingInspirationSection";
import styles from "./BeyondProfessionalWorkSection.module.css";

export function BeyondProfessionalWorkSection() {
  const beyond = useBeyondContent();
  const data = beyond.data ?? beyondContentFixture;
  const experienceImage = getBeyondExperienceBackgroundImage();

  return (
    <section
      id={BEYOND_SECTION_ID}
      className={styles.section}
      aria-labelledby="beyond-page-label"
    >
      <div
        className={styles.experienceArea}
        style={{ backgroundImage: `url(${experienceImage})` }}
      >
        <div className={styles.experienceScrimBase} aria-hidden />
        <div className={styles.experienceScrim} aria-hidden />
        <Container width="wide" className={styles.experienceContainer}>
          <header className={`type-section-intro ${styles.sectionHeader}`}>
            <p className="type-label type-label--beyond">Beyond</p>
            <h2 id="beyond-page-label" className="type-heading">
              Beyond Professional Work
            </h2>
          </header>

          <div className={styles.experienceStack}>
            <PhilosophySection items={data.philosophy} />
            {data.inspiration.length > 0 || data.interests.length > 0 ? (
              <div className={styles.readingInterestsRow}>
                {data.inspiration.length > 0 ? (
                  <div className={styles.experiencePanel}>
                    <ReadingInspirationSection items={data.inspiration} />
                  </div>
                ) : null}
                {data.interests.length > 0 ? (
                  <div className={styles.experiencePanel}>
                    <InterestsSection items={data.interests} />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </Container>
      </div>
    </section>
  );
}