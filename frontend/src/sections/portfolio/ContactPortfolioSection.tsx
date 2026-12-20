import { Container } from "@/components/layout/Container";
import { CONTACT_SECTION_ID } from "@/config/contactSection";
import { beyondContentFixture } from "@/fixtures/beyondContent.fixture";
import { useBeyondContent } from "@/hooks/useBeyondContent";
import { resolveProfileConnections, useProfileConnections } from "@/hooks/useProfileConnections";
import { BeyondContactHealth } from "./beyond/BeyondContactHealth";
import { ContactConnectionSection } from "./beyond/ContactConnectionSection";
import { TerminalClosing } from "./beyond/TerminalClosing";
import styles from "./ContactPortfolioSection.module.css";

export function ContactPortfolioSection() {
  const beyond = useBeyondContent();
  const data = beyond.data ?? beyondContentFixture;
  const profileQuery = useProfileConnections();
  const profileAvailability = resolveProfileConnections(profileQuery).availability;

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
        />
        <TerminalClosing content={data.terminal_closing} />
        <BeyondContactHealth />
      </Container>
    </section>
  );
}