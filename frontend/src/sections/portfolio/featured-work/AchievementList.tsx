import { useMemo } from "react";
import type { Achievement } from "@/types/work";
import { cleanText, parseRank } from "@/utils/featuredWorkTiles";
import { ExpandableTileRail } from "./ExpandableTileRail";
import styles from "./AchievementList.module.css";

type AchievementListProps = {
  achievements: Achievement[];
};

export function AchievementList({ achievements }: AchievementListProps) {
  const items = useMemo(
    () =>
      achievements.map((achievement) => {
        const name = achievement.competitionName.trim();
        const rank = cleanText(achievement.rank);
        const description = cleanText(achievement.description);
        return {
          id: achievement.id,
          accessibleName: rank ? `${name}, ${rank}` : name,
          identifier: parseRank(rank) ?? { figure: name, kind: "words" as const },
          title: rank ? name : null,
          details: description ? <p className={styles.description}>{description}</p> : null,
        };
      }),
    [achievements],
  );

  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="achievements-heading">
      <h2 id="achievements-heading" className={`type-heading ${styles.heading}`}>
        Achievements &amp; Competitions
      </h2>
      <ExpandableTileRail
        label="Achievements and competitions"
        variant="achievement"
        items={items}
      />
    </section>
  );
}
