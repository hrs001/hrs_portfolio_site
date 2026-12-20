import { useState } from "react";
import styles from "./CoverImage.module.css";

type CoverImageProps = {
  src: string | null | undefined;
  alt: string;
  className?: string;
};

export function CoverImage({ src, alt, className }: CoverImageProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  if (!showImage) {
    return <div className={`${styles.placeholder} ${className ?? ""}`} aria-hidden />;
  }

  return (
    <img
      className={`${styles.image} ${className ?? ""}`}
      src={src!}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}