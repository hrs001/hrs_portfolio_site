import type { Certification } from "@/types/work";
import { formatMonthYear } from "@/utils/formatDateRange";
import styles from "./CertificationList.module.css";

type CertificationEntryProps = {
  certification: Certification;
};

function formatCertDate(iso: string | null): string | null {
  if (!iso) return null;
  return formatMonthYear(iso);
}

export function CertificationEntry({ certification }: CertificationEntryProps) {
  const issued = formatCertDate(certification.issueDate);
  const expires = formatCertDate(certification.expiryDate);
  const hasVerify = Boolean(certification.verificationUrl?.trim());
  const hasMetaLine = issued || expires || hasVerify;

  return (
    <li className={styles.entry}>
      <p className={styles.metaLine}>
        <span>{certification.name}</span>
        {" · "}
        <span className={styles.issuer}>{certification.issuer}</span>
      </p>
      {hasMetaLine ? (
        <p className={styles.metaSecondary}>
          {issued ? <span>Issued {issued}</span> : null}
          {expires ? <span>{issued ? " · " : ""}Expires {expires}</span> : null}
          {hasVerify ? (
            <>
              {issued || expires ? " · " : ""}
              <a
                className={styles.verify}
                href={certification.verificationUrl!}
                target="_blank"
                rel="noopener noreferrer"
              >
                Verify Credential
              </a>
            </>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}