import { Container } from "@/components/layout/Container";
import { CONTACT_SECTION_ID } from "@/config/contactSection";
import { CmsSectionLoading } from "@/components/cms/CmsSectionLoading";
import { ErrorState } from "@/components/ui/ErrorState";
import { useBeyondContent } from "@/hooks/useBeyondContent";
import { resolveProfileConnections, useProfileConnections } from "@/hooks/useProfileConnections";
import { isContentCacheNotReady } from "@/utils/cmsQuery";
import { BeyondContactHealth } from "./beyond/BeyondContactHealth";
import { ContactConnectionSection } from "./beyond/ContactConnectionSection";
import { TerminalClosing } from "./beyond/TerminalClosing";
import styles from "./ContactPortfolioSection.module.css";

export function ContactPortfolioSection() {
  const beyond = useBeyondContent();
  const profileQuery = useProfileConnections();
  const profileAvailability = resolveProfileConnections(profileQuery).availability;

  if ((beyond.isPending && !beyond.data) || (profileQuery.isPending && !profileQuery.data)) {
    return (
      <section id={CONTACT_SECTION_ID} className={styles.section}>
        <CmsSectionLoading />
      </section>
    );
  }

  if (beyond.isError) {
    return (
      <section id={CONTACT_SECTION_ID} className={styles.section}>
        <Container width="wide" className={styles.inner}>
          <ErrorState
            title={
              isContentCacheNotReady(beyond.error)
                ? "Contact content is loading"
                : "Unable to load contact content"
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

  return (
    <section
      id={CONTACT_SECTION_ID}
      className={styles.section}
      aria-labelledby="contact-connection-heading"
    >
      <Container width="wide" className={styles.inner}>
        <ContactConnectionSection
          contact={data.contact}
          socialLinks={data.social_links}
          resources={data.personal_resources}
          availability={profileAvailability}
          contactSectionIntro={data.contact_section_intro}
        />
        <TerminalClosing content={data.terminal_closing} />
        <BeyondContactHealth />
      </Container>
    </section>
  );
}