import type { PhilosophyItem } from "@/types/beyond";
import { selectBeyondQuote } from "@/utils/beyondDock";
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
  const quote = selectBeyondQuote(items);
  if (!quote) return null;

  return (
    <section className={styles.section} aria-label="Quote">
      <div className={styles.quotePanel}>
        <blockquote className={styles.quoteBlock}>
          <p className={`type-display ${styles.quoteText}`}>
            {emphasiseText(quote.body, quote.emphasis ?? [])}
          </p>
        </blockquote>
      </div>
    </section>
  );
}
