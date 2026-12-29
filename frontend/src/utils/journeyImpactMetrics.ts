import type { JourneyAchievement } from "@/types/journey";

export type JourneyMetricAchievement = JourneyAchievement & {
  highlight: string;
};

export function partitionJourneyAchievements(achievements: JourneyAchievement[]): {
  metrics: JourneyMetricAchievement[];
  textOnly: JourneyAchievement[];
} {
  const metrics: JourneyMetricAchievement[] = [];
  const textOnly: JourneyAchievement[] = [];

  for (const item of achievements) {
    const figure = item.highlight?.trim();
    if (figure) {
      metrics.push({ ...item, highlight: figure });
    } else if (item.text.trim()) {
      textOnly.push(item);
    }
  }

  return { metrics, textOnly };
}