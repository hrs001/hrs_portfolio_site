import type { MouseEvent } from "react";
import buttonStyles from "@/components/ui/Button.module.css";
import { usePortfolioSectionNav } from "@/hooks/usePortfolioSectionNav";
import { ProfileLinkIcon } from "@/sections/portfolio/beyond/ProfileLinkIcon";
import type { ProfileConnectionsContent } from "@/types/profile";
import { cn } from "@/utils/cn";
import { inPageSectionIdFromHref } from "@/utils/inPageSectionLink";
import styles from "./ConnectionStrip.module.css";

type ConnectionStripProps = {
  connections: ProfileConnectionsContent;
};

export function ConnectionStrip({ connections }: ConnectionStripProps) {
  const goToSection = usePortfolioSectionNav();
  const hasResume = Boolean(connections.resume?.fileUrl);
  const visibleSocial = connections.socialLinks;
  const hasContact = Boolean(connections.contactCta?.href);
  const availability = connections.availability;

  if (!hasResume && visibleSocial.length === 0 && !hasContact && !availability) {
    return null;
  }

  const handleInPageNav =
    (href: string) => (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
      const sectionId = inPageSectionIdFromHref(href);
      if (!sectionId) return;
      event.preventDefault();
      goToSection(sectionId);
    };

  return (
    <div className={styles.wrap}>
      <div className={styles.strip} aria-label="Connect">
        <div className={styles.resume}>
          {hasResume && connections.resume ? (
            <a
              className={cn(buttonStyles.button, buttonStyles.primary)}
              href={connections.resume.fileUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
            >
              {connections.resume.label}
            </a>
          ) : null}
        </div>

        {visibleSocial.length > 0 ? (
          <div className={styles.social}>
            {visibleSocial.map((link) => (
              <a
                key={link.id}
                className={styles.socialLink}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
              >
                <ProfileLinkIcon platform={link.platform} size={22} />
              </a>
            ))}
          </div>
        ) : null}

        {availability ? (
          <div className={styles.availability} aria-label="Availability">
            <p className={`type-label ${styles.availabilityLabel}`}>Availability</p>
            <p className={styles.availabilityStatus}>{availability.status}</p>
            {availability.detail ? (
              <p className={styles.availabilityDetail}>{availability.detail}</p>
            ) : null}
          </div>
        ) : null}

        <div className={styles.contact}>
          {hasContact && connections.contactCta ? (
            inPageSectionIdFromHref(connections.contactCta.href) ? (
              <button
                type="button"
                className={cn(buttonStyles.button, buttonStyles.secondary)}
                onClick={handleInPageNav(connections.contactCta.href)}
              >
                {connections.contactCta.label}
              </button>
            ) : (
              <a
                className={cn(buttonStyles.button, buttonStyles.secondary)}
                href={connections.contactCta.href}
              >
                {connections.contactCta.label}
              </a>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}