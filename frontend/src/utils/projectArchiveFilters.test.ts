import { describe, expect, it } from "vitest";
import type { ProjectPublic } from "@/types/project";
import {
  deriveTechnologyOptions,
  filterArchiveProjects,
  normalizeTechnologyTag,
} from "@/utils/projectArchiveFilters";

function makeProject(id: string, technologies: string[]): ProjectPublic {
  return {
    project_id: id,
    title: id,
    short_description: "desc",
    overview: null,
    problem_statement: null,
    github_url: null,
    demo_url: null,
    featured: false,
    year: 2026,
    categories: ["AI"],
    technologies,
    thumbnail_url: null,
    archive_sort_order: 1,
    featured_sort_order: null,
    objectives: [],
    key_features: [],
    outcomes: [],
  };
}

describe("projectArchiveFilters", () => {
  it("normalizes GPT and GPT-4 into a single canonical GPT-4 tag", () => {
    expect(normalizeTechnologyTag("GPT")).toBe("GPT-4");
    expect(normalizeTechnologyTag("GPT-4")).toBe("GPT-4");
    expect(normalizeTechnologyTag("PyTorch")).toBe("PyTorch");

    const projects = [makeProject("p1", ["Python", "GPT"]), makeProject("p2", ["GPT-4", "FAISS"])];
    expect(deriveTechnologyOptions(projects)).toEqual(["FAISS", "GPT-4", "Python"]);

    const matched = filterArchiveProjects(projects, { technologies: ["GPT-4"], categories: [] });
    expect(matched.map((p) => p.project_id)).toEqual(["p1", "p2"]);
  });
});
