import { Container } from "@/components/layout/Container";
import { PROFILE_SECTION_ID } from "@/config/profile";
import type { ProfileOverviewData } from "@/types/profile";
import { ActivityPanel } from "./profile/ActivityPanel";
import { ConnectionStrip } from "./profile/ConnectionStrip";
import { ProfessionalIntroduction } from "./profile/ProfessionalIntroduction";
import { ProfileIdentity } from "./profile/ProfileIdentity";
import styles from "./ProfileOverviewSection.module.css";

export type ProfileOverviewSectionProps = {
  data: ProfileOverviewData;
};

export function ProfileOverviewSection({ data }: ProfileOverviewSectionProps) {
  return (
    <section
      id={PROFILE_SECTION_ID}
      className={styles.section}
      aria-labelledby="profile-overview-label"
    >
      <div className={styles.inner}>
        <Container width="wide">
          <header className={`type-section-intro ${styles.sectionHeader}`}>
            <p className="type-label type-label--profile">Profile</p>
            <h2 id="profile-overview-label" className="type-heading">
              Profile Overview
            </h2>
          </header>

          <div className={styles.grid}>
            <ProfileIdentity
              identity={data.identity}
              image={data.image}
              logo={data.logo}
            />

            <ProfessionalIntroduction content={data.introduction} />

            <div className={styles.activityStack}>
              <ActivityPanel
                title="Currently Working On"
                items={data.activity.currentlyWorkingOn}
              />
              <ActivityPanel title="Ongoing Projects" items={data.activity.ongoingProjects} />
              <ActivityPanel title="Upcoming Projects" items={data.activity.upcomingProjects} />
            </div>
          </div>

          <ConnectionStrip connections={data.connections} />
        </Container>
      </div>
    </section>
  );
}