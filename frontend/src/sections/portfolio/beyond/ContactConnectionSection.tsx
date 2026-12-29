import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import type { BeyondContactInfo, PersonalResourceItem, SocialLinkItem } from "@/types/beyond";
import {
  resolveDirectContactMethods,
  sortResumeEntries,
  sortSocialLinks,
} from "@/utils/beyondContactMethods";
import { IconButton } from "@/components/ui/IconButton";
import { ContactMethodIcon } from "./ContactMethodIcon";
import { ContactForm } from "./ContactForm";
import { ProfileLinkIcon } from "./ProfileLinkIcon";
import styles from "./ContactConnectionSection.module.css";

type ContactConnectionSectionProps = {
  contact: BeyondContactInfo;
  socialLinks: SocialLinkItem[];
  resources: PersonalResourceItem[];
};

export function ContactConnectionSection({
  contact,
  socialLinks,
  resources,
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

      <div className={styles.layout}>
        <div className={styles.info}>
          {directMethods.length > 0 ? (
            <div className={styles.group}>
              <p className={`type-label ${styles.groupTitle}`}>Direct Contact</p>
              <ul className={styles.methodList}>
                {directMethods.map((method) => (
                  <li key={method.id} className={styles.methodItem}>
                    <DirectContactRow method={method} />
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
                      <span className={styles.profileLabel}>{link.label}</span>
                      <ExternalLink
                        className={styles.externalIcon}
                        size={14}
                        aria-hidden
                        strokeWidth={2}
                      />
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
                    <p className={styles.resumeTitle}>{resume.title}</p>
                    <a
                      className={styles.resumeAction}
                      href={resume.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Resume
                    </a>
                  </li>
                ))}
              </ul>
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

function DirectContactRow({
  method,
}: {
  method: ReturnType<typeof resolveDirectContactMethods>[number];
}) {
  const kind = method.kind.toLowerCase();
  const isEmail = kind === "email";
  const canCopy = kind === "email" || kind === "phone" || kind === "whatsapp";

  return (
    <div className={styles.methodRow}>
      <a
        className={styles.methodLink}
        href={method.href}
        target={isEmail ? undefined : "_blank"}
        rel={isEmail ? undefined : "noopener noreferrer"}
      >
        <ContactMethodIcon kind={method.kind} />
        <span className={styles.methodValue}>{method.display}</span>
      </a>
      {canCopy ? <CopyContactButton kind={kind} value={method.display} /> : null}
    </div>
  );
}

function copyActionLabel(kind: string, copied: boolean): string {
  if (kind === "phone") return copied ? "Phone copied" : "Copy phone";
  if (kind === "whatsapp") return copied ? "WhatsApp copied" : "Copy WhatsApp";
  return copied ? "Email copied" : "Copy email";
}

function CopyContactButton({ kind, value }: { kind: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <IconButton
      className={styles.copyButton}
      label={copyActionLabel(kind, copied)}
      onClick={() => void handleCopy()}
    >
      {copied ? <Check size={16} aria-hidden strokeWidth={2} /> : <Copy size={16} aria-hidden strokeWidth={2} />}
    </IconButton>
  );
}
