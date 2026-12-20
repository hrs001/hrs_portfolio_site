import { Badge } from "@/components/ui/Badge";
import type { ProfileIdentityContent, ProfileImageConfig, ProfileLogoConfig } from "@/types/profile";
import styles from "./ProfileIdentity.module.css";

type ProfileIdentityProps = {
  identity: ProfileIdentityContent;
  image: ProfileImageConfig;
  logo: ProfileLogoConfig;
};

export function ProfileIdentity({ identity, image, logo }: ProfileIdentityProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.photoFrame}>
        {image.src ? (
          <img
            className={styles.photo}
            src={image.src}
            alt={image.alt}
            width={640}
            height={800}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: image.objectPosition }}
          />
        ) : (
          <div className={styles.placeholder} aria-hidden />
        )}
        {logo.src ? (
          <img className={styles.logo} src={logo.src} alt={logo.alt} width={48} height={48} />
        ) : null}
      </div>

      <div className={styles.identity}>
        <p className={`type-heading ${styles.name}`}>{identity.name}</p>
        {identity.tagline ? <p className={styles.tagline}>{identity.tagline}</p> : null}
        {identity.location ? <p className={styles.location}>{identity.location}</p> : null}
        {identity.specialisations.length > 0 ? (
          <div className={styles.tags}>
            {identity.specialisations.map((item) => (
              <Badge key={item} accent="profile">
                {item}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}