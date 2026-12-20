import type { Certification } from "@/types/work";
import { CertificationEntry } from "./CertificationEntry";
import styles from "./CertificationList.module.css";

type CertificationListProps = {
  certifications: Certification[];
};

export function CertificationList({ certifications }: CertificationListProps) {
  if (certifications.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="certifications-heading">
      <div className={styles.majorCard}>
        <h2 id="certifications-heading" className={`type-heading ${styles.heading}`}>
          Certifications
        </h2>
        <ul className={styles.list}>
          {certifications.map((item) => (
            <CertificationEntry key={item.id} certification={item} />
          ))}
        </ul>
      </div>
    </section>
  );
}