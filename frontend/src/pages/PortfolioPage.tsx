import { BEYOND_SECTION_ID } from "@/config/beyond";
import { CONTACT_SECTION_ID } from "@/config/contactSection";
import { FEATURED_WORK_SECTION_ID } from "@/config/hero";
import { PROFILE_SECTION_ID } from "@/config/profile";
import { JOURNEY_SECTION_ID } from "@/config/journey";
import { CmsCacheUnavailable } from "@/components/cms/CmsCacheUnavailable";
import { CmsSectionLoading } from "@/components/cms/CmsSectionLoading";
import { FeaturedWorkSection } from "@/sections/portfolio/FeaturedWorkSection";
import { HeroSection } from "@/sections/portfolio/HeroSection";
import { JourneySection } from "@/sections/portfolio/JourneySection";
import { BeyondProfessionalWorkSection } from "@/sections/portfolio/BeyondProfessionalWorkSection";
import { ContactPortfolioSection } from "@/sections/portfolio/ContactPortfolioSection";
import { ProfileOverviewSection } from "@/sections/portfolio/ProfileOverviewSection";
import { useFeaturedWorkContent } from "@/hooks/useFeaturedWorkContent";
import { useHeroContent } from "@/hooks/useHeroContent";
import { useJourneyContent } from "@/hooks/useJourneyContent";
import { navigationHasSection, useNavigation } from "@/hooks/useNavigation";
import { useProfileOverview } from "@/hooks/useProfileOverview";
import { isContentCacheNotReady, isSectionNotPublished } from "@/utils/cmsQuery";
import styles from "./PortfolioPage.module.css";

export function PortfolioPage() {
  const navigation = useNavigation();

  const showProfile = navigationHasSection(navigation.data, PROFILE_SECTION_ID);
  const showJourney = navigationHasSection(navigation.data, JOURNEY_SECTION_ID);
  const showWork = navigationHasSection(navigation.data, FEATURED_WORK_SECTION_ID);
  const showBeyond = navigationHasSection(navigation.data, BEYOND_SECTION_ID);
  const showContact = navigationHasSection(navigation.data, CONTACT_SECTION_ID);

  const hero = useHeroContent(navigation.isSuccess);
  const profileOverview = useProfileOverview(showProfile);
  const journey = useJourneyContent(showJourney);
  const featuredWork = useFeaturedWorkContent(showWork);

  if (navigation.isPending && !navigation.data) {
    return (
      <div className={styles.page}>
        <CmsSectionLoading />
      </div>
    );
  }

  if (navigation.isError && isContentCacheNotReady(navigation.error)) {
    return (
      <div className={styles.page}>
        <CmsCacheUnavailable onRetry={() => void navigation.refetch()} />
      </div>
    );
  }

  if (navigation.isError) {
    return (
      <div className={styles.page}>
        <CmsCacheUnavailable onRetry={() => void navigation.refetch()} />
      </div>
    );
  }

  const heroData = !hero.isError ? hero.data : undefined;
  const heroHidden =
    (hero.isError && isSectionNotPublished(hero.error)) ||
    (hero.isSuccess && !hero.data);

  return (
    <div className={styles.page}>
      {hero.isPending && !heroHidden ? <CmsSectionLoading /> : null}
      {heroData ? (
        <HeroSection
          content={heroData.content}
          image={heroData.image}
          featuredWorkSectionId={FEATURED_WORK_SECTION_ID}
          contactSectionId={CONTACT_SECTION_ID}
        />
      ) : null}

      {showProfile && profileOverview.data ? (
        <ProfileOverviewSection data={profileOverview.data} />
      ) : showProfile && profileOverview.isPending ? (
        <CmsSectionLoading />
      ) : null}

      {showJourney && journey.data ? (
        <JourneySection content={journey.data} />
      ) : showJourney && journey.isPending ? (
        <CmsSectionLoading />
      ) : null}

      {showWork && featuredWork.data ? (
        <FeaturedWorkSection content={featuredWork.data} />
      ) : showWork && featuredWork.isPending ? (
        <CmsSectionLoading />
      ) : null}

      {showBeyond ? <BeyondProfessionalWorkSection /> : null}

      {showContact ? <ContactPortfolioSection /> : null}
    </div>
  );
}