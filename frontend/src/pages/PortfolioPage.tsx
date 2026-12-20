import { buildFeaturedWorkContent } from "@/config/featuredWork";
import { buildJourneyContent } from "@/config/journey";
import { buildProfileOverviewData } from "@/config/profile";
import { FEATURED_WORK_SECTION_ID, getContactHref, getHeroImageConfig } from "@/config/hero";
import { heroContentDevFixture } from "@/fixtures/heroContent.fixture";
import { FeaturedWorkSection } from "@/sections/portfolio/FeaturedWorkSection";
import { HeroSection } from "@/sections/portfolio/HeroSection";
import { JourneySection } from "@/sections/portfolio/JourneySection";
import { BeyondProfessionalWorkSection } from "@/sections/portfolio/BeyondProfessionalWorkSection";
import { ContactPortfolioSection } from "@/sections/portfolio/ContactPortfolioSection";
import { ProfileOverviewSection } from "@/sections/portfolio/ProfileOverviewSection";
import styles from "./PortfolioPage.module.css";

export function PortfolioPage() {
  const profileData = buildProfileOverviewData();
  const featuredWorkContent = buildFeaturedWorkContent();
  const journeyContent = buildJourneyContent();

  return (
    <div className={styles.page}>
      <HeroSection
        content={heroContentDevFixture}
        image={getHeroImageConfig()}
        contactHref={getContactHref()}
        featuredWorkSectionId={FEATURED_WORK_SECTION_ID}
      />

      <ProfileOverviewSection data={profileData} />

      <JourneySection content={journeyContent} />

      <FeaturedWorkSection content={featuredWorkContent} />

      <BeyondProfessionalWorkSection />

      <ContactPortfolioSection />
    </div>
  );
}