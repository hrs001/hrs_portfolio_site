import { describe, expect, it } from "vitest";

import { partitionJourneyAchievements } from "./journeyImpactMetrics";

describe("partitionJourneyAchievements", () => {
  it("splits metric highlights from text-only achievements", () => {
    const { metrics, textOnly } = partitionJourneyAchievements([
      { id: "a1", highlight: "35%", text: "Improved recommendation relevance" },
      { id: "a2", text: "Shipped end-to-end pipeline" },
      { id: "a3", highlight: " ", text: "Blank highlight ignored as text" },
    ]);

    expect(metrics).toHaveLength(1);
    expect(metrics[0].id).toBe("a1");
    expect(textOnly.map((item) => item.id)).toEqual(["a2", "a3"]);
  });
});