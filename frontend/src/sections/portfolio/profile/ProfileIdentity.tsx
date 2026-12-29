import type {
  ProfileAvailabilityContent,
  ProfileIdentityContent,
  ProfileImageConfig,
} from "@/types/profile";
import styles from "./ProfileIdentity.module.css";

type ProfileIdentityProps = {
  identity: ProfileIdentityContent;
  image: ProfileImageConfig;
  availability: ProfileAvailabilityContent | null;
};

export function ProfileIdentity({
  identity,
  image,
  availability,
}: ProfileIdentityProps) {
  const objectPosition = image.objectPosition || "50% 12%";

  return (
    <div className={styles.photoColumn}>
      {image.src ? (
        <img
          className={styles.photo}
          src={image.src}
          alt={image.alt}
          width={720}
          height={960}
          loading="lazy"
          decoding="async"
          style={{ objectPosition }}
        />
      ) : (
        <div className={styles.placeholder} aria-hidden />
      )}
      <div className={styles.scrim} aria-hidden />
      <div className={styles.overlay}>
        {identity.name ? <p className={styles.name}>{identity.name}</p> : null}
        {identity.tagline ? <p className={styles.role}>{identity.tagline}</p> : null}
        {identity.location ? <p className={styles.location}>{identity.location}</p> : null}
        {identity.specialisations.length > 0 ? (
          <p className={styles.specialisations}>{identity.specialisations.join(" · ")}</p>
        ) : null}
        {availability?.status ? (
          <p className={styles.availability}>
            <span className={styles.availabilityLabel}>Availability</span>
            <span>{availability.status}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
