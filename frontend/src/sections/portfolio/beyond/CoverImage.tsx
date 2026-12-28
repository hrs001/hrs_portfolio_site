import { useState } from "react";
import { BookOpen, FileText, Lightbulb, Sparkles } from "lucide-react";
import styles from "./CoverImage.module.css";

type CoverImageProps = {
  src: string | null | undefined;
  alt: string;
  category?: string;
  className?: string;
};

function FallbackGlyph({ category }: { category?: string }) {
  const normalized = (category ?? "").trim().toLowerCase();
  if (normalized === "idea") {
    return <Lightbulb size={20} strokeWidth={1.75} aria-hidden />;
  }
  if (normalized === "article" || normalized === "paper") {
    return <FileText size={20} strokeWidth={1.75} aria-hidden />;
  }
  if (normalized === "book") {
    return <BookOpen size={20} strokeWidth={1.75} aria-hidden />;
  }
  return <Sparkles size={18} strokeWidth={1.75} aria-hidden />;
}

export function CoverImage({ src, alt, category, className }: CoverImageProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  if (!showImage) {
    return (
      <div className={`${styles.placeholder} ${className ?? ""}`} aria-hidden>
        <span className={styles.placeholderGlyph}>
          <FallbackGlyph category={category} />
        </span>
      </div>
    );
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
