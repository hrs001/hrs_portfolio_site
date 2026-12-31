import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FilterChip } from "@/components/ui/FilterChip";
import { FilterChipGrid } from "@/sections/project-archive/FilterChipGrid";
import type { ProjectArchiveFilterState } from "@/utils/projectArchiveFilters";
import {
  countActiveProjectArchiveFilters,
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
  const [techQuery, setTechQuery] = useState("");
  const activeCount = countActiveProjectArchiveFilters(filters);
  const filtersActive = hasActiveProjectArchiveFilters(filters);

  const visibleTechOptions = useMemo(() => {
    const q = techQuery.trim().toLowerCase();
    if (!q) return technologyOptions;
    return technologyOptions.filter((tech) => tech.toLowerCase().includes(q));
  }, [technologyOptions, techQuery]);

  const clearAll = () => {
    onFiltersChange({ technologies: [], categories: [] });
    setTechQuery("");
  };

  const searchInputId = `${id}-tech-search`;

  return (
    <div
      id={id}
      className={className ? `${styles.panel} ${className}` : styles.panel}
      role="region"
      aria-label="Project filters"
    >
      <div className={styles.topRow}>
        {matchCount !== undefined ? (
          <p className={styles.matchCount} aria-live="polite" aria-atomic="true">
            <span className={styles.matchCountValue}>{matchCount}</span>
            <span className={styles.matchCountLabel}>
              {matchCount === 1 ? "matching project" : "matching projects"}
            </span>
          </p>
        ) : (
          <span className={styles.activeSummary}>
            {activeCount > 0 ? `${activeCount} active` : "Filter by stack or domain"}
          </span>
        )}
        <Button
          type="button"
          variant="tertiary"
          className={styles.clearButton}
          disabled={!filtersActive && !techQuery}
          onClick={clearAll}
        >
          {activeCount > 0 ? `Clear all (${activeCount})` : "Clear all"}
        </Button>
      </div>

      <div className={styles.filterGroup}>
        <h3 className={styles.filterHeading} id={`${id}-categories-heading`}>
          Categories
        </h3>
        {categoryOptions.length === 0 ? (
          <p className={styles.filterEmptyOptions}>No categories in published projects.</p>
        ) : (
          <FilterChipGrid
            labelledBy={`${id}-categories-heading`}
            itemCount={categoryOptions.length}
          >
            {categoryOptions.map((category) => (
              <FilterChip
                key={category}
                className={styles.filterChip}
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
            ))}
          </FilterChipGrid>
        )}
      </div>

      <div className={styles.filterGroup}>
        <div className={styles.groupHeaderRow}>
          <h3 className={styles.filterHeading} id={`${id}-technologies-heading`}>
            Technologies
          </h3>
          <span className={styles.groupMeta}>{visibleTechOptions.length}</span>
        </div>

        {technologyOptions.length > 6 ? (
          <div className={styles.searchBox}>
            <Search size={14} className={styles.searchIcon} aria-hidden />
            <label htmlFor={searchInputId} className="sr-only">
              Search technologies
            </label>
            <input
              id={searchInputId}
              type="search"
              value={techQuery}
              onChange={(event) => setTechQuery(event.target.value)}
              placeholder="Search technologies…"
              className={styles.searchInput}
              autoComplete="off"
            />
            {techQuery ? (
              <button
                type="button"
                className={styles.searchClear}
                aria-label="Clear technology search"
                onClick={() => setTechQuery("")}
              >
                <X size={14} aria-hidden />
              </button>
            ) : null}
          </div>
        ) : null}

        {technologyOptions.length === 0 ? (
          <p className={styles.filterEmptyOptions}>No technologies in published projects.</p>
        ) : visibleTechOptions.length === 0 ? (
          <p className={styles.filterEmptyOptions}>No technologies match &ldquo;{techQuery}&rdquo;.</p>
        ) : (
          <FilterChipGrid
            labelledBy={`${id}-technologies-heading`}
            itemCount={visibleTechOptions.length}
            desktopScrollable
          >
            {visibleTechOptions.map((tech) => (
              <FilterChip
                key={tech}
                className={styles.filterChip}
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
            ))}
          </FilterChipGrid>
        )}
      </div>
    </div>
  );
}
