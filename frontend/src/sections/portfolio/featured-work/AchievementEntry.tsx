import type { Achievement } from "@/types/work";
import entryStyles from "./AchievementList.module.css";
import timelineStyles from "./WorkImpactTimeline.module.css";

type AchievementEntryProps = {
  achievement: Achievement;
};

export function AchievementEntry({ achievement }: AchievementEntryProps) {
  return (
    <li className={timelineStyles.entry}>
      <div className={timelineStyles.marker} aria-hidden />
      <div className={timelineStyles.body}>
        <p className={timelineStyles.metaLine}>
          <span>{achievement.competitionName}</span>
          {achievement.rank ? (
            <>
              {" "}
              · <span className={timelineStyles.metaAccent}>{achievement.rank}</span>
            </>
          ) : null}
        </p>
        {achievement.description ? (
          <p className={`${timelineStyles.description} ${entryStyles.description}`}>
            {achievement.description}
          </p>
        ) : null}
      </div>
    </li>
  );
}