import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

import type { SkillCategory, TechnicalSkill } from "@/types/journey";
import { buildSkillCategoryPanels } from "@/utils/skillCategoryPanels";
import { SkillTag } from "./SkillTag";
import styles from "./TechnicalExpertise.module.css";

type TechnicalExpertiseProps = {
  categories: SkillCategory[];
  skills: TechnicalSkill[];
};

export function TechnicalExpertise({ categories, skills }: TechnicalExpertiseProps) {
  const panels = useMemo(
    () => buildSkillCategoryPanels(categories, skills),
    [categories, skills],
  );
  const tablistId = useId();
  const [selectedId, setSelectedId] = useState(() => panels[0]?.id ?? "");

  useEffect(() => {
    if (panels.length === 0) return;
    if (!panels.some((panel) => panel.id === selectedId)) {
      setSelectedId(panels[0].id);
    }
  }, [panels, selectedId]);

  const selectCategory = useCallback((categoryId: string) => {
    setSelectedId(categoryId);
  }, []);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = panels.length - 1;
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = index === lastIndex ? 0 : index + 1;
    } else if (event.key === "ArrowLeft") {
      nextIndex = index === 0 ? lastIndex : index - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = lastIndex;
    } else {
      return;
    }
    event.preventDefault();
    const target = panels[nextIndex];
    if (!target) return;
    selectCategory(target.id);
    document.getElementById(`${tablistId}-tab-${target.id}`)?.focus();
  };

  if (panels.length === 0) return null;

  const selectedPanel = panels.find((panel) => panel.id === selectedId) ?? panels[0];
  const gridVars = {
    "--skills-category-count": String(panels.length),
  } as CSSProperties;

  return (
    <div className={styles.root}>
      <div
        className={styles.desktopStrip}
        role="presentation"
        style={gridVars}
        data-category-count={panels.length}
      >
        {panels.map((panel) => (
          <section
            key={panel.id}
            className={styles.desktopColumn}
            aria-labelledby={`${tablistId}-heading-${panel.id}`}
          >
            <h4 id={`${tablistId}-heading-${panel.id}`} className={styles.categoryHeading}>
              {panel.title}
            </h4>
            <div className={styles.skillTags} role="list" aria-label={panel.title}>
              {panel.skills.map((skill) => (
                <span key={skill.id} role="listitem">
                  <SkillTag label={skill.name} />
                </span>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className={styles.mobileShell}>
        <div
          id={tablistId}
          className={styles.tabList}
          role="tablist"
          aria-label="Skill categories"
        >
          {panels.map((panel, index) => {
            const selected = panel.id === selectedId;
            return (
              <button
                key={panel.id}
                id={`${tablistId}-tab-${panel.id}`}
                type="button"
                role="tab"
                className={styles.tab}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                aria-controls={`${tablistId}-panel-${panel.id}`}
                onClick={() => selectCategory(panel.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {panel.title}
              </button>
            );
          })}
        </div>

        <div
          key={selectedPanel.id}
          id={`${tablistId}-panel-${selectedPanel.id}`}
          role="tabpanel"
          className={styles.mobilePanel}
          aria-labelledby={`${tablistId}-tab-${selectedPanel.id}`}
        >
          <div className={styles.mobileFade} role="list" aria-label={selectedPanel.title}>
            {selectedPanel.skills.map((skill) => (
              <span key={skill.id} role="listitem">
                <SkillTag label={skill.name} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}