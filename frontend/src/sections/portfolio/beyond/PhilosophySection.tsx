import type { CSSProperties } from "react";
import type { PhilosophyItem } from "@/types/beyond";
import { InterestIcon } from "./InterestIcon";
import styles from "./PhilosophySection.module.css";

function emphasiseText(body: string, phrases: string[]) {
  if (phrases.length === 0) return body;
  let nodes: Array<string | { key: string; text: string }> = [body];
  phrases.forEach((phrase, index) => {
    if (!phrase) return;
    const next: typeof nodes = [];
    nodes.forEach((node) => {
      if (typeof node !== "string") {
        next.push(node);
        return;
      }
      const parts = node.split(phrase);
      parts.forEach((part, i) => {
        if (part) next.push(part);
        if (i < parts.length - 1) next.push({ key: `${phrase}-${index}-${i}`, text: phrase });
      });
    });
    nodes = next;
  });
  return nodes.map((node) =>
    typeof node === "string" ? (
      node
    ) : (
      <em key={node.key} className={styles.emphasis}>
        {node.text}
      </em>
    ),
  );
}

type PhilosophySectionProps = {
  items: PhilosophyItem[];
};

export function PhilosophySection({ items }: PhilosophySectionProps) {
  if (items.length === 0) return null;

  const quotes = items.filter((item) => item.variant === "quote");
  const principles = items.filter((item) => item.variant === "principle");

  return (
    <section className={styles.section} aria-labelledby="philosophy-heading">
      <h3 id="philosophy-heading" className="type-heading">
        Personal Philosophy &amp; Perspectives
      </h3>

      {quotes.length > 0 ? (
        <ul className={styles.quoteList}>
          {quotes.map((item) => (
            <li key={item.id} className={styles.quoteItem}>
              <blockquote className={styles.quoteBlock}>
                <p className={`type-display ${styles.quoteText}`}>
                  {emphasiseText(item.body, item.emphasis)}
                </p>
              </blockquote>
              {item.image_url ? (
                <img
                  className={styles.supportImage}
                  src={item.image_url}
                  alt={item.image_alt?.trim() || (item.title ? `${item.title} illustration` : "Philosophy visual")}
                  loading="lazy"
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {principles.length > 0 ? (
        <ul
          className={styles.principlesGrid}
          data-count={principles.length}
          style={{ "--principle-count": principles.length } as CSSProperties}
        >
          {principles.map((item) => (
            <li key={item.id} className={styles.principle}>
              <article>
                <div className={styles.principleHeader}>
                  {item.icon ? (
                    <span className={styles.iconWrap}>
                      <InterestIcon name={item.icon} />
                    </span>
                  ) : null}
                  {item.title ? (
                    <p className={`type-heading ${styles.principleTitle}`}>{item.title}</p>
                  ) : null}
                </div>
                <p className={styles.principleBody}>{item.body}</p>
                {item.image_url ? (
                  <img
                    className={styles.supportImage}
                    src={item.image_url}
                    alt={item.image_alt?.trim() || (item.title ? `${item.title} illustration` : "Principle visual")}
                    loading="lazy"
                  />
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}