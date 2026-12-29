import { describe, expect, it } from "vitest";

import type { SkillCategory, TechnicalSkill } from "@/types/journey";
import { buildSkillCategoryPanels } from "./skillCategoryPanels";

const categories: SkillCategory[] = [
  { id: "cat-b", title: "B", sortOrder: 2 },
  { id: "cat-a", title: "A", sortOrder: 1 },
];

const skills: TechnicalSkill[] = [
  { id: "s2", name: "Zed", categoryId: "cat-a", sortOrder: 2 },
  { id: "s1", name: "Alpha", categoryId: "cat-a", sortOrder: 1 },
  { id: "s3", name: "Other", categoryId: "cat-b", sortOrder: 1 },
  { id: "s4", name: "Hidden", categoryId: "missing", sortOrder: 1 },
];

describe("buildSkillCategoryPanels", () => {
  it("orders categories and skills within each panel", () => {
    const panels = buildSkillCategoryPanels(categories, skills);
    expect(panels.map((p) => p.id)).toEqual(["cat-a", "cat-b"]);
    expect(panels[0].skills.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(panels[1].skills.map((s) => s.id)).toEqual(["s3"]);
  });
});