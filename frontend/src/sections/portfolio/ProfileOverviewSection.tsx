import { Container } from "@/components/layout/Container";
import { PROFILE_SECTION_ID } from "@/config/profile";
import {
  resolveProfileConnections,
  useProfileConnections,
} from "@/hooks/useProfileConnections";
import type { ProfileOverviewData } from "@/types/profile";
import { ActivityPanel } from "./profile/ActivityPanel";
import { ProfessionalIntroduction } from "./profile/ProfessionalIntroduction";
import { ProfileIdentity } from "./profile/ProfileIdentity";
import styles from "./ProfileOverviewSection.module.css";

export type ProfileOverviewSectionProps = {
  data: ProfileOverviewData;
};

export function ProfileOverviewSection({ data }: ProfileOverviewSectionProps) {
  const connections = resolveProfileConnections(useProfileConnections());

  return (
    <section
      id={PROFILE_SECTION_ID}
      className={styles.section}
      aria-labelledby="profile-overview-label"
    >
      <div className={styles.inner}>
        <Container width="wide">
          <div className={styles.layout}>
            <ProfileIdentity
              identity={data.identity}
              image={data.image}
              availability={connections.availability}
            />

            <div className={styles.content}>
              <ProfessionalIntroduction content={data.introduction} />

              <div className={styles.activityPanel}>
                <ActivityPanel
                  title="Currently Working On"
                  items={data.activity.currentlyWorkingOn}
                />
                <ActivityPanel
                  title="Upcoming Projects"
                  items={data.activity.upcomingProjects}
                />
              </div>
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
