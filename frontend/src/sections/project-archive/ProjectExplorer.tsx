import { type Ref, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { ProjectArchiveFilterPanel } from "@/sections/project-archive/ProjectArchiveFilterPanel";
import type { ProjectPublic } from "@/types/project";
import {
  countActiveProjectArchiveFilters,
  type ProjectArchiveFilterState,
} from "@/utils/projectArchiveFilters";
import { cn } from "@/utils/cn";
import styles from "./ProjectExplorer.module.css";

export type ProjectExplorerFilterMode = "inline" | "overlay";

type ProjectExplorerProps = {
  filteredProjects: ProjectPublic[];
  selectedId: string | null;
  onSelectProject: (projectId: string) => void;
  filters: ProjectArchiveFilterState;
  onFiltersChange: (next: ProjectArchiveFilterState) => void;
  technologyOptions: string[];
  categoryOptions: string[];
  filterMode: ProjectExplorerFilterMode;
  filtersOpen: boolean;
  onFilterButtonClick: () => void;
  filterButtonRef?: Ref<HTMLButtonElement>;
  layout?: "desktop" | "mobile";
  listScrollClassName?: string;
};

export function ProjectExplorer({
  filteredProjects,
  selectedId,
  onSelectProject,
  filters,
  onFiltersChange,
  technologyOptions,
  categoryOptions,
  filterMode,
  filtersOpen,
  onFilterButtonClick,
  filterButtonRef,
  layout = "desktop",
  listScrollClassName,
}: ProjectExplorerProps) {
  const matchCount = filteredProjects.length;
  const activeFilterCount = countActiveProjectArchiveFilters(filters);
  const filterPanelId =
    filterMode === "inline" ? "project-explorer-filters" : "project-explorer-filters-mobile";
  const headingId =
    layout === "mobile" ? "project-explorer-heading-mobile" : "project-explorer-heading-desktop";

  return (
    <nav
      className={cn(styles.explorer, layout === "mobile" && styles.explorerMobile)}
      aria-labelledby={headingId}
    >
      <div className={styles.chrome}>
        <div className={styles.headerRow}>
          <h2 id={headingId} className={styles.heading}>
            Project Explorer
          </h2>
          <div className={styles.headerActions}>
            <Button
              ref={filterButtonRef}
              type="button"
              variant="secondary"
              className={styles.filterButton}
              aria-expanded={filtersOpen}
              aria-controls={filterMode === "inline" ? filterPanelId : undefined}
              aria-haspopup={filterMode === "overlay" ? "dialog" : undefined}
              onClick={onFilterButtonClick}
            >
              {activeFilterCount > 0 ? `Filter (${activeFilterCount})` : "Filter"}
            </Button>
            <p className={styles.matchCount} aria-live="polite" aria-atomic="true">
              <span className={styles.matchCountValue}>{matchCount}</span>
              <span className={styles.matchCountLabel}>
                {matchCount === 1 ? "project" : "projects"}
              </span>
            </p>
          </div>
        </div>

        {filterMode === "inline" && filtersOpen ? (
          <ProjectArchiveFilterPanel
            id={filterPanelId}
            className={styles.inlineFilterPanel}
            filters={filters}
            technologyOptions={technologyOptions}
            categoryOptions={categoryOptions}
            onFiltersChange={onFiltersChange}
          />
        ) : null}
      </div>

      <ProjectExplorerList
        filteredProjects={filteredProjects}
        selectedId={selectedId}
        onSelectProject={onSelectProject}
        listScrollClassName={listScrollClassName}
        layout={layout}
      />
    </nav>
  );
}

type ProjectExplorerListProps = {
  filteredProjects: ProjectPublic[];
  selectedId: string | null;
  onSelectProject: (projectId: string) => void;
  listScrollClassName?: string;
  layout: "desktop" | "mobile";
};

function firstCategoryLabel(project: ProjectPublic): string | null {
  const label = project.categories.map((c) => c.trim()).find(Boolean);
  return label ?? null;
}

function ProjectExplorerList({
  filteredProjects,
  selectedId,
  onSelectProject,
  listScrollClassName,
  layout,
}: ProjectExplorerListProps) {
  const activeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const node = activeButtonRef.current;
    if (!node) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "instant" : "smooth" });
  }, [selectedId, filteredProjects.length]);

  return (
    <div
      className={cn(
        styles.listScroll,
        layout === "desktop" && styles.listScrollDesktop,
        listScrollClassName,
      )}
    >
      <ul className={styles.projectList} role="list">
        {filteredProjects.map((project) => {
          const isActive = project.project_id === selectedId;
          const categoryLabel = firstCategoryLabel(project);
          return (
            <li key={project.project_id} className={styles.projectListItem}>
              <button
                ref={isActive ? activeButtonRef : undefined}
                type="button"
                className={cn(styles.row, isActive && styles.rowActive)}
                aria-current={isActive ? "true" : undefined}
                onClick={() => onSelectProject(project.project_id)}
              >
                {categoryLabel ? (
                  <span className={styles.rowCategory}>{categoryLabel}</span>
                ) : null}
                <span className={styles.rowTitle}>{project.title}</span>
                {project.short_description ? (
                  <span className={styles.rowSummary}>{project.short_description}</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}