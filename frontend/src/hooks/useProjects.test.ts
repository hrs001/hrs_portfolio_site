import { describe, expect, it } from "vitest";
import { resolvePublishedProjectItems } from "@/hooks/useProjects";
import type { ProjectPublic } from "@/types/project";

const projectFixtureRow = {
  project_id: "p1",
  title: "T",
  short_description: "S",
  categories: ["Web"],
  technologies: ["TS"],
  archive_sort_order: 1,
  featured: false,
  featured_sort_order: null,
  year: 2024,
  thumbnail_url: null,
  overview: null,
  objectives: [],
  key_features: [],
  outcomes: [],
  github_url: null,
  demo_url: null,
  problem_statement: null,
} satisfies ProjectPublic;

describe("resolvePublishedProjectItems", () => {
  it("does not fall back to fixtures on error", () => {
    const items = resolvePublishedProjectItems({
      isSuccess: false,
      isError: true,
      isPending: false,
      data: undefined,
    });
    expect(items).toEqual([]);
  });

  it("returns published items on success", () => {
    const items = resolvePublishedProjectItems({
      isSuccess: true,
      isError: false,
      isPending: false,
      data: { items: [projectFixtureRow] },
    });
    expect(items).toHaveLength(1);
  });
});