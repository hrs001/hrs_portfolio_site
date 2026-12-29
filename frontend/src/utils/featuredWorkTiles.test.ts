import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AchievementList } from "@/sections/portfolio/featured-work/AchievementList";
import { CertificationList } from "@/sections/portfolio/featured-work/CertificationList";
import { FeaturedWorkSection } from "@/sections/portfolio/FeaturedWorkSection";
import type { FeaturedWorkContent } from "@/types/work";
import {
  computeRailGeometry,
  fitIdentifier,
  MIN_COMPRESSED,
  MIN_RESTING,
  parseRank,
  RAIL_GAP,
} from "./featuredWorkTiles";

const content: FeaturedWorkContent = {
  intro: { title: "Selected Work & Impact", introduction: "Intro" },
  achievements: [
    {
      id: "ach-01",
      competitionName: "Agentic Arena",
      rank: "50th / 1000+ Teams",
      description: "Built an agentic pipeline.",
      sortOrder: 1,
    },
  ],
  positions: [
    {
      id: "por-01",
      roleTitle: "Sponsorship Head",
      organization: "Kshitij",
      startDate: "2024-07-01",
      endDate: "2025-04-30",
      responsibilities: ["Led a team"],
      outcomes: "Raised funds",
      sortOrder: 1,
    },
  ],
  certifications: [
    {
      id: "cert-01",
      name: "Artificial Intelligence Fundamentals",
      issuer: "IBM SkillsBuild",
      issueDate: null,
      expiryDate: null,
      verificationUrl: null,
      sortOrder: 1,
    },
    {
      id: "cert-02",
      name: "Summer Analytics 2024",
      issuer: "IIT Guwahati",
      issueDate: "2024-06-01",
      expiryDate: "2027-06-01",
      verificationUrl: "https://example.com/verify",
      sortOrder: 2,
    },
  ],
};

describe("featured work tiles", () => {
  it("renders achievement ranks and competition names", () => {
    const html = renderToStaticMarkup(
      createElement(AchievementList, { achievements: content.achievements }),
    );
    expect(html).toContain("50th / 1000+ Teams");
    expect(html).toContain("Agentic Arena");
    expect(html).toContain("Built an agentic pipeline.");
    expect(html).not.toContain("AGENTIC ARENA");
    expect(html).toContain('aria-expanded="false"');
  });

  it("renders certification details and omits missing optional fields", () => {
    const html = renderToStaticMarkup(
      createElement(CertificationList, { certifications: content.certifications }),
    );
    expect(html).toContain("Artificial Intelligence Fundamentals");
    expect(html).toContain("IBM SkillsBuild");
    expect(html).toContain("Issued");
    expect(html).toContain("Jun 2024");
    expect(html).toContain("Expires");
    expect(html).toContain("Jun 2027");
    expect(html).toContain("https://example.com/verify");
    expect(html).not.toContain("Issued</dt></div><div");
    expect(html.match(/<dt>Issued<\/dt>/g)?.length).toBe(1);
    expect(html).not.toContain("Verify credential</a></div></div></article><article");
  });
});

describe("FeaturedWorkSection presentation", () => {
  it("does not render positions of responsibility", () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(
          QueryClientProvider,
          { client: new QueryClient() },
          createElement(FeaturedWorkSection, { content }),
        ),
      ),
    );
    expect(html).not.toContain("Positions of Responsibility");
    expect(html).not.toContain("Sponsorship Head");
    expect(html).toContain("Achievements");
    expect(html).toContain("Certifications");
  });
});

describe("missing optional fields", () => {
  it("omits blank certification fields", () => {
    const html = renderToStaticMarkup(
      createElement(CertificationList, {
        certifications: [
          { ...content.certifications[0], issueDate: " ", expiryDate: "", verificationUrl: "" },
        ],
      }),
    );
    expect(html).toContain("IBM SkillsBuild");
    expect(html).not.toContain("<dt>Issued</dt>");
    expect(html).not.toContain("Expires");
    expect(html).not.toContain("Verify credential");
  });

  it("falls back to the competition name when an achievement has no rank", () => {
    const html = renderToStaticMarkup(
      createElement(AchievementList, {
        achievements: [{ ...content.achievements[0], rank: null, description: null }],
      }),
    );
    expect(html).toContain(">Agentic Arena</span>");
    expect(html).toContain('data-has-details="false"');
    expect(html).not.toContain('role="region"');
  });
});

describe("parseRank", () => {
  it.each([
    ["50th / 1000+ Teams", { figure: "50", suffix: "th", qualifier: "/ 1000+ Teams", kind: "figure" }],
    ["3rd Rank", { figure: "3", suffix: "rd", kind: "figure" }],
    ["01", { figure: "01", kind: "figure" }],
    ["#2", { figure: "2", kind: "figure" }],
    ["Rank 7 out of 300", { figure: "7", qualifier: "out of 300", kind: "figure" }],
    ["Top 5%", { figure: "5%", prefix: "Top", kind: "figure" }],
    ["Finalist", { figure: "Finalist", kind: "words" }],
    ["1-10", { figure: "1-10", kind: "words" }],
  ])("parses %s", (rank, expected) => {
    expect(parseRank(rank)).toEqual(expected);
  });

  it("returns null for a missing rank", () => {
    expect(parseRank(null)).toBeNull();
    expect(parseRank("  ")).toBeNull();
  });
});

describe("computeRailGeometry", () => {
  it.each([2, 3, 4, 5, 6])("fits %i tiles in a desktop rail", (count) => {
    const g = computeRailGeometry(1184, count);
    if (g.mode !== "row") throw new Error("expected row");
    expect(g.expanded).toBeGreaterThan(g.resting);
    expect(g.compressed).toBeLessThan(g.resting);
    expect(g.expanded + g.compressed * (count - 1) + RAIL_GAP * (count - 1)).toBeCloseTo(1184);
  });

  it("uses scroll when tiles no longer fit comfortably at the minimum resting width", () => {
    expect(computeRailGeometry(720, 3).mode).toBe("row");
    const crowded = computeRailGeometry(720, 6);
    expect(crowded.mode).toBe("scroll");
    if (crowded.mode === "scroll") {
      expect(crowded.resting).toBe(MIN_RESTING);
      expect(crowded.compressed).toBe(MIN_COMPRESSED);
      expect(crowded.trackWidth).toBe(6 * MIN_RESTING + RAIL_GAP * 5);
      expect(crowded.trackWidth).toBeGreaterThan(720);
    }
    expect(computeRailGeometry(1184, 8).mode).toBe("scroll");
    expect(computeRailGeometry(1184, 15).mode).toBe("scroll");
  });

  it("stacks only when the viewport is too narrow for a horizontal rail", () => {
    expect(computeRailGeometry(358, 2).mode).toBe("stack");
    expect(computeRailGeometry(500, 12).mode).toBe("stack");
  });

  it.each([
    [1184, 2, "row"],
    [1184, 4, "row"],
    [1184, 6, "row"],
    [1184, 8, "scroll"],
    [1184, 12, "scroll"],
    [1184, 15, "scroll"],
    [390, 8, "stack"],
  ] as const)("width %i with %i tiles → %s", (width, count, mode) => {
    expect(computeRailGeometry(width, count).mode).toBe(mode);
  });

  it.each([8, 12, 15])("scroll track width grows with %i tiles", (count) => {
    const g = computeRailGeometry(1184, count);
    if (g.mode !== "scroll") throw new Error("expected scroll");
    expect(g.trackWidth).toBe(count * MIN_RESTING + RAIL_GAP * (count - 1));
    expect(g.expanded).toBeGreaterThanOrEqual(460);
    expect(g.expanded).toBeLessThanOrEqual(1184);
  });
});

describe("fitIdentifier", () => {
  it("shrinks type to fit narrower boxes", () => {
    const id = parseRank("150th")!;
    expect(fitIdentifier(id, { width: 80, height: 200, max: 130 })).toBeLessThan(
      fitIdentifier(id, { width: 400, height: 200, max: 130 }),
    );
  });
});
