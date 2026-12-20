import { Button } from "@/components/ui/Button";
import { Container } from "@/components/layout/Container";
import buttonStyles from "@/components/ui/Button.module.css";
import { FEATURED_WORK_SECTION_ID } from "@/config/hero";
import type { HeroContent, HeroImageConfig } from "@/types/hero";
import { cn } from "@/utils/cn";
import { scrollToSection } from "@/utils/scrollToSection";
import styles from "./HeroSection.module.css";

export type HeroSectionProps = {
  content: HeroContent;
  image: HeroImageConfig;
  contactHref: string | null;
  featuredWorkSectionId?: string;
};

export function HeroSection({
  content,
  image,
  contactHref,
  featuredWorkSectionId = FEATURED_WORK_SECTION_ID,
}: HeroSectionProps) {
  const handleExplore = () => scrollToSection(featuredWorkSectionId);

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
            fetchPriority="high"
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
            {contactHref ? (
              <a
                className={cn(buttonStyles.button, buttonStyles.secondary)}
                href={contactHref}
              >
                {content.contactCtaLabel}
              </a>
            ) : (
              <Button
                variant="secondary"
                disabled
                title="Set VITE_CONTACT_HREF in .env to enable this action"
              >
                {content.contactCtaLabel}
              </Button>
            )}
          </div>

          {!image.src ? (
            <p className={styles.missingAsset} role="status">
              Hero photograph not configured. Set VITE_HERO_IMAGE_SRC (see src/assets/images/README.md).
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}