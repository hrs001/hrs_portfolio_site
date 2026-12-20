import { Button } from "@/components/ui/Button";
import { FilterChip } from "@/components/ui/FilterChip";
import type { ProjectArchiveFilterState } from "@/utils/projectArchiveFilters";
import {
  hasActiveProjectArchiveFilters,
  toggleFilterValue,
} from "@/utils/projectArchiveFilters";
import styles from "./ProjectArchiveFilterPanel.module.css";

export type ProjectArchiveFilterPanelProps = {
  id: string;
  filters: ProjectArchiveFilterState;
  technologyOptions: string[];
  categoryOptions: string[];
  onFiltersChange: (next: ProjectArchiveFilterState) => void;
  matchCount?: number;
  className?: string;
};

export function ProjectArchiveFilterPanel({
  id,
  filters,
  technologyOptions,
  categoryOptions,
  onFiltersChange,
  matchCount,
  className,
}: ProjectArchiveFilterPanelProps) {
  const filtersActive = hasActiveProjectArchiveFilters(filters);

  const clearAll = () => {
    onFiltersChange({ technologies: [], categories: [] });
  };

  return (
    <div
      id={id}
      className={className ? `${styles.panel} ${className}` : styles.panel}
      role="region"
      aria-label="Project filters"
    >
      {matchCount !== undefined ? (
        <p className={styles.matchCount} aria-live="polite" aria-atomic="true">
          <span className={styles.matchCountValue}>{matchCount}</span>
          <span className={styles.matchCountLabel}>
            {matchCount === 1 ? "matching project" : "matching projects"}
          </span>
        </p>
      ) : null}

      <div className={styles.filterGroup}>
        <h3 className={styles.filterHeading} id={`${id}-technologies-heading`}>
          Technologies
        </h3>
        <div
          className={styles.chipRow}
          role="group"
          aria-labelledby={`${id}-technologies-heading`}
        >
          {technologyOptions.length === 0 ? (
            <p className={styles.filterEmptyOptions}>No technologies in published projects.</p>
          ) : (
            technologyOptions.map((tech) => (
              <FilterChip
                key={tech}
                selected={filters.technologies.includes(tech)}
                onClick={() =>
                  onFiltersChange({
                    ...filters,
                    technologies: toggleFilterValue(filters.technologies, tech),
                  })
                }
              >
                {tech}
              </FilterChip>
            ))
          )}
        </div>
      </div>

      <div className={styles.filterGroup}>
        <h3 className={styles.filterHeading} id={`${id}-categories-heading`}>
          Categories
        </h3>
        <div
          className={styles.chipRow}
          role="group"
          aria-labelledby={`${id}-categories-heading`}
        >
          {categoryOptions.length === 0 ? (
            <p className={styles.filterEmptyOptions}>No categories in published projects.</p>
          ) : (
            categoryOptions.map((category) => (
              <FilterChip
                key={category}
                selected={filters.categories.includes(category)}
                onClick={() =>
                  onFiltersChange({
                    ...filters,
                    categories: toggleFilterValue(filters.categories, category),
                  })
                }
              >
                {category}
              </FilterChip>
            ))
          )}
        </div>
      </div>

      <div className={styles.filterActions}>
        <Button type="button" variant="tertiary" disabled={!filtersActive} onClick={clearAll}>
          Clear all
        </Button>
      </div>
    </div>
  );
}