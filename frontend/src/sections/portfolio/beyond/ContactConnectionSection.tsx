import type {
  BeyondContactInfo,
  PersonalResourceItem,
  SocialLinkItem,
} from "@/types/beyond";
import type { ProfileAvailabilityContent } from "@/types/profile";
import {
  resolveDirectContactMethods,
  sortResumeEntries,
  sortSocialLinks,
} from "@/utils/beyondContactMethods";
import { ContactMethodIcon } from "./ContactMethodIcon";
import { ContactForm } from "./ContactForm";
import { ProfileLinkIcon } from "./ProfileLinkIcon";
import styles from "./ContactConnectionSection.module.css";

type ContactConnectionSectionProps = {
  contact: BeyondContactInfo;
  socialLinks: SocialLinkItem[];
  resources: PersonalResourceItem[];
  availability: ProfileAvailabilityContent | null;
  contactSectionIntro?: string | null;
};

export function ContactConnectionSection({
  contact,
  socialLinks,
  resources,
  availability,
  contactSectionIntro,
}: ContactConnectionSectionProps) {
  const directMethods = resolveDirectContactMethods(contact);
  const profiles = sortSocialLinks(socialLinks);
  const resumes = sortResumeEntries(resources);

  return (
    <div className={styles.section}>
      <header className={`type-section-intro ${styles.sectionIntro}`}>
        <p className="type-label type-label--contact">Contact</p>
        <h3 id="contact-connection-heading" className={`type-heading ${styles.heading}`}>
          Contact &amp; Connection
        </h3>
      </header>
      {contactSectionIntro?.trim() ? (
        <p className={`type-body ${styles.intro}`}>{contactSectionIntro.trim()}</p>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.info}>
          {directMethods.length > 0 ? (
            <div className={styles.group}>
              <p className={`type-label ${styles.groupTitle}`}>Direct Contact</p>
              <ul className={styles.methodList}>
                {directMethods.map((method) => (
                  <li key={method.id}>
                    <a
                      className={styles.methodLink}
                      href={method.href}
                      target={method.kind.toLowerCase() === "email" ? undefined : "_blank"}
                      rel={
                        method.kind.toLowerCase() === "email"
                          ? undefined
                          : "noopener noreferrer"
                      }
                    >
                      <ContactMethodIcon kind={method.kind} />
                      <span className={styles.methodCopy}>
                        <span className={styles.methodLabel}>{method.label}</span>
                        <span className={styles.methodValue}>{method.display}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {profiles.length > 0 ? (
            <div className={styles.group}>
              <p className={`type-label ${styles.groupTitle}`}>Find Me Online</p>
              <ul className={styles.profileGrid}>
                {profiles.map((link) => (
                  <li key={link.id}>
                    <a
                      className={styles.profileLink}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ProfileLinkIcon platform={link.platform} />
                      <span>{link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {resumes.length > 0 ? (
            <div className={styles.group}>
              <p className={`type-label ${styles.groupTitle}`}>Resume Library</p>
              <ul className={styles.resumeList}>
                {resumes.map((resume) => (
                  <li key={resume.id} className={styles.resumeItem}>
                    <ResumeRow resume={resume} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {availability ? (
            <div className={styles.group}>
              <p className={`type-label ${styles.groupTitle}`}>Availability</p>
              <p className={styles.availabilityStatus}>{availability.status}</p>
              {availability.detail ? (
                <p className={styles.availabilityDetail}>{availability.detail}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className={styles.formColumn}>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

function ResumeRow({ resume }: { resume: PersonalResourceItem }) {
  return (
    <>
      <div className={styles.resumeMeta}>
        <p className={styles.resumeTitle}>{resume.title}</p>
        {resume.category ? <p className={styles.resumeCategory}>{resume.category}</p> : null}
        {resume.description ? (
          <p className={styles.resumeDesc}>{resume.description}</p>
        ) : null}
      </div>
      <a
        className={styles.resumeAction}
        href={resume.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        View Resume
      </a>
    </>
  );
}