import { describe, expect, it } from "vitest";
import { parseOutcomeLine } from "./projectOutcomeDisplay";

describe("parseOutcomeLine", () => {
  it("parses separated metric label", () => {
    const r = parseOutcomeLine("42% — model accuracy on holdout set");
    expect(r.kind).toBe("metric");
    if (r.kind === "metric") {
      expect(r.value).toBe("42%");
      expect(r.label).toContain("accuracy");
    }
  });

  it("falls back to qualitative prose", () => {
    const r = parseOutcomeLine("Delivered production-ready dashboard for stakeholders");
    expect(r.kind).toBe("qualitative");
  });
});