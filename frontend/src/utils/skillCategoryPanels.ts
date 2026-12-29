import type { SkillCategory, TechnicalSkill } from "@/types/journey";

export type SkillCategoryPanel = SkillCategory & {
  skills: TechnicalSkill[];
};

export function buildSkillCategoryPanels(
  categories: SkillCategory[],
  skills: TechnicalSkill[],
): SkillCategoryPanel[] {
  const ordered = [...categories].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title),
  );
  const buckets = new Map(ordered.map((category) => [category.id, [] as TechnicalSkill[]]));

  for (const skill of skills) {
    const bucket = buckets.get(skill.categoryId);
    if (bucket) {
      bucket.push(skill);
    }
  }

  for (const list of buckets.values()) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }

  return ordered.map((category) => ({
    ...category,
    skills: buckets.get(category.id) ?? [],
  }));
}