"""Default five-category taxonomy and legacy skill-id assignments for CMS migration."""

from __future__ import annotations

from schemas.cms_content import JourneySkillCategoryItem

DEFAULT_SKILL_CATEGORIES: tuple[JourneySkillCategoryItem, ...] = (
    JourneySkillCategoryItem(id="cat-programming", title="Programming & SQL", sort_order=1),
    JourneySkillCategoryItem(id="cat-ml-ai", title="Machine Learning & AI", sort_order=2),
    JourneySkillCategoryItem(id="cat-libraries", title="Libraries & Frameworks", sort_order=3),
    JourneySkillCategoryItem(id="cat-data", title="Data, BI & Storage", sort_order=4),
    JourneySkillCategoryItem(id="cat-platform", title="Cloud & DevOps", sort_order=5),
)

LEGACY_SKILL_CATEGORY_BY_ID: dict[str, str] = {
    "sk-01": "cat-programming",
    "sk-02": "cat-programming",
    "sk-03": "cat-ml-ai",
    "sk-04": "cat-ml-ai",
    "sk-05": "cat-ml-ai",
    "sk-06": "cat-ml-ai",
    "sk-07": "cat-ml-ai",
    "sk-08": "cat-ml-ai",
    "sk-09": "cat-ml-ai",
    "sk-10": "cat-ml-ai",
    "sk-11": "cat-ml-ai",
    "sk-12": "cat-ml-ai",
    "sk-13": "cat-libraries",
    "sk-14": "cat-libraries",
    "sk-15": "cat-libraries",
    "sk-16": "cat-libraries",
    "sk-17": "cat-libraries",
    "sk-18": "cat-libraries",
    "sk-19": "cat-libraries",
    "sk-20": "cat-libraries",
    "sk-21": "cat-libraries",
    "sk-22": "cat-libraries",
    "sk-23": "cat-libraries",
    "sk-24": "cat-libraries",
    "sk-25": "cat-libraries",
    "sk-26": "cat-libraries",
    "sk-27": "cat-libraries",
    "sk-28": "cat-data",
    "sk-29": "cat-platform",
    "sk-30": "cat-data",
    "sk-31": "cat-data",
    "sk-32": "cat-data",
    "sk-33": "cat-platform",
    "sk-34": "cat-platform",
    "sk-35": "cat-platform",
    "sk-36": "cat-platform",
    "sk-37": "cat-platform",
    "sk-38": "cat-data",
    "sk-39": "cat-data",
    "sk-40": "cat-data",
    "sk-41": "cat-platform",
}


def resolve_legacy_category_id(skill_id: str, category_id: str) -> str:
    if category_id:
        return category_id
    return LEGACY_SKILL_CATEGORY_BY_ID.get(skill_id, "")