import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { ProjectArchiveFilterPanel } from "@/sections/project-archive/ProjectArchiveFilterPanel";
import type { ProjectArchiveFilterState } from "@/utils/projectArchiveFilters";
import styles from "./ProjectArchiveMobileFilterOverlay.module.css";

type ProjectArchiveMobileFilterOverlayProps = {
  open: boolean;
  onClose: () => void;
  filters: ProjectArchiveFilterState;
  onFiltersChange: (next: ProjectArchiveFilterState) => void;
  technologyOptions: string[];
  categoryOptions: string[];
  matchCount: number;
  filterButtonRef: React.RefObject<HTMLButtonElement | null>;
};

export function ProjectArchiveMobileFilterOverlay({
  open,
  onClose,
  filters,
  onFiltersChange,
  technologyOptions,
  categoryOptions,
  matchCount,
  filterButtonRef,
}: ProjectArchiveMobileFilterOverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (panelRef.current?.contains(target)) return;
      if (filterButtonRef.current?.contains(target)) return;
      onClose();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, onClose, filterButtonRef]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className={styles.panel}
      role="dialog"
      aria-modal="false"
      aria-labelledby="mobile-archive-filter-title"
      data-filter-panel
    >
      <header className={styles.panelHeader}>
        <h2 id="mobile-archive-filter-title" className={styles.panelTitle}>
          Filter
        </h2>
        <Button
          ref={closeButtonRef}
          type="button"
          variant="secondary"
          className={styles.closeButton}
          onClick={onClose}
        >
          Close
        </Button>
      </header>
      <ProjectArchiveFilterPanel
        id="mobile-archive-filters"
        filters={filters}
        technologyOptions={technologyOptions}
        categoryOptions={categoryOptions}
        onFiltersChange={onFiltersChange}
        matchCount={matchCount}
      />
    </div>
  );
}