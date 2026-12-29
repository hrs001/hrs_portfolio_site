import { ArrowUpRight } from "lucide-react";
import { useMemo } from "react";
import type { Certification } from "@/types/work";
import { cleanText } from "@/utils/featuredWorkTiles";
import { formatMonthYear } from "@/utils/formatDateRange";
import { ExpandableTileRail } from "./ExpandableTileRail";
import styles from "./CertificationList.module.css";

type CertificationListProps = {
  certifications: Certification[];
};

function formatCertDate(iso: string | null): string | null {
  const value = cleanText(iso);
  return value ? formatMonthYear(value) : null;
}

export function CertificationList({ certifications }: CertificationListProps) {
  const items = useMemo(
    () =>
      certifications.map((certification) => {
        const name = certification.name.trim().replace(/\s+/g, " ");
        const issuer = cleanText(certification.issuer);
        const issued = formatCertDate(certification.issueDate);
        const expires = formatCertDate(certification.expiryDate);
        const verifyUrl = cleanText(certification.verificationUrl);
        const hasFacts = Boolean(issuer || issued || expires);

        return {
          id: certification.id,
          accessibleName: issuer ? `${name}, ${issuer}` : name,
          identifier: { figure: name, kind: "words" as const },
          details:
            hasFacts || verifyUrl ? (
              <div className={styles.details}>
                {hasFacts ? (
                  <dl className={styles.facts}>
                    {issuer ? (
                      <div className={styles.fact}>
                        <dt>Issued by</dt>
                        <dd className={styles.issuer}>{issuer}</dd>
                      </div>
                    ) : null}
                    {issued ? (
                      <div className={`${styles.fact} ${styles.date}`}>
                        <dt>Issued</dt>
                        <dd>{issued}</dd>
                      </div>
                    ) : null}
                    {expires ? (
                      <div className={`${styles.fact} ${styles.date}`}>
                        <dt>Expires</dt>
                        <dd>{expires}</dd>
                      </div>
                    ) : null}
                  </dl>
                ) : null}
                {verifyUrl ? (
                  <a
                    className={styles.verify}
                    href={verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Verify credential
                    <ArrowUpRight size={16} aria-hidden="true" />
                    <span className="sr-only"> (opens in new tab)</span>
                  </a>
                ) : null}
              </div>
            ) : null,
        };
      }),
    [certifications],
  );

  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="certifications-heading">
      <h2 id="certifications-heading" className={`type-heading ${styles.heading}`}>
        Certifications
      </h2>
      <ExpandableTileRail label="Certifications" variant="certification" items={items} />
    </section>
  );
}
