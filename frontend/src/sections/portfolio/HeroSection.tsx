import { Button } from "@/components/ui/Button";
import { Container } from "@/components/layout/Container";
import { CONTACT_SECTION_ID } from "@/config/contactSection";
import { FEATURED_WORK_SECTION_ID } from "@/config/hero";
import { usePortfolioSectionNav } from "@/hooks/usePortfolioSectionNav";
import type { HeroContent, HeroImageConfig } from "@/types/hero";
import styles from "./HeroSection.module.css";

export type HeroSectionProps = {
  content: HeroContent;
  image: HeroImageConfig;
  featuredWorkSectionId?: string;
  contactSectionId?: string;
};

export function HeroSection({
  content,
  image,
  featuredWorkSectionId = FEATURED_WORK_SECTION_ID,
  contactSectionId = CONTACT_SECTION_ID,
}: HeroSectionProps) {
  const goToSection = usePortfolioSectionNav();
  const handleExplore = () => goToSection(featuredWorkSectionId);
  const handleContact = () => goToSection(contactSectionId);

  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-name">
      <div className={styles.media} aria-hidden={image.src ? undefined : "true"}>
        {image.src ? (
          <img
            className={styles.photo}
            src={image.src}
            alt={image.alt}
            width={1920}
            height={1280}
            {...({ fetchpriority: "high" } as Record<string, string>)}
            decoding="async"
          />
        ) : (
          <div className={styles.placeholder} />
        )}
        <div className={styles.warmWash} />
        <div className={styles.scrim} />
      </div>

      <Container width="wide" className={styles.inner}>
        <div className={styles.content}>
          <p className={`type-label ${styles.eyebrow}`}>Portfolio</p>
          <h1 id="hero-name" className={`type-display ${styles.name}`}>
            {content.name}
          </h1>
          {content.tagline ? (
            <p className={styles.tagline}>{content.tagline}</p>
          ) : null}
          {content.introduction ? (
            <p className={styles.intro}>{content.introduction}</p>
          ) : null}

          <div className={styles.actions}>
            <Button type="button" variant="primary" onClick={handleExplore}>
              {content.exploreCtaLabel}
            </Button>
            <Button type="button" variant="secondary" onClick={handleContact}>
              {content.contactCtaLabel}
            </Button>
          </div>

          {!image.src ? (
            <p className={styles.missingAsset} role="status">
              Hero photograph is not configured in the CMS.
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}