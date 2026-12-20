import buttonStyles from "@/components/ui/Button.module.css";
import type { ProfileConnectionsConfig } from "@/types/profile";
import { cn } from "@/utils/cn";
import { SocialBrandIcon } from "./SocialBrandIcon";
import { getSocialLabel } from "./socialLabels";
import styles from "./ConnectionStrip.module.css";

type ConnectionStripProps = {
  connections: ProfileConnectionsConfig;
};

const socialEntries: Array<{
  key: keyof Pick<
    ProfileConnectionsConfig,
    "linkedinUrl" | "githubUrl" | "kaggleUrl" | "huggingfaceUrl"
  >;
  platform: "linkedin" | "github" | "kaggle" | "huggingface";
}> = [
  { key: "linkedinUrl", platform: "linkedin" },
  { key: "githubUrl", platform: "github" },
  { key: "kaggleUrl", platform: "kaggle" },
  { key: "huggingfaceUrl", platform: "huggingface" },
];

export function ConnectionStrip({ connections }: ConnectionStripProps) {
  const visibleSocial = socialEntries.filter((entry) => connections[entry.key]);
  const hasResume = Boolean(connections.resumeUrl);
  const hasContact = Boolean(connections.contactHref);

  if (!hasResume && visibleSocial.length === 0 && !hasContact) {
    return null;
  }

  return (
    <div className={styles.strip} aria-label="Connect">
      <div className={styles.resume}>
        {hasResume && connections.resumeUrl ? (
          <a
            className={cn(buttonStyles.button, buttonStyles.primary)}
            href={connections.resumeUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
          >
            Download Resume
          </a>
        ) : null}
      </div>

      {visibleSocial.length > 0 ? (
        <div className={styles.social}>
          {visibleSocial.map(({ key, platform }) => {
            const href = connections[key]!;
            return (
              <a
                key={key}
                className={styles.socialLink}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={getSocialLabel(platform)}
              >
                <SocialBrandIcon platform={platform} />
              </a>
            );
          })}
        </div>
      ) : null}

      <div className={styles.contact}>
        {hasContact && connections.contactHref ? (
          <a
            className={cn(buttonStyles.button, buttonStyles.secondary)}
            href={connections.contactHref}
          >
            {connections.contactLabel}
          </a>
        ) : null}
      </div>
    </div>
  );
}