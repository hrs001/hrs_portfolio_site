import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Container } from "@/components/layout/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProjectDataPreviewNotice } from "@/components/shared/ProjectDataPreviewNotice";
import { useArchiveProjectSelection } from "@/hooks/useArchiveProjectSelection";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePortfolioSnapshot } from "@/hooks/usePortfolioSnapshot";
import { useResolvedProjectList } from "@/hooks/useProjects";
import { ProjectArchiveMobileFilterOverlay } from "@/sections/project-archive/ProjectArchiveMobileFilterOverlay";
import { ProjectArchiveMobileTabs, type ProjectArchiveMobileTab } from "@/sections/project-archive/ProjectArchiveMobileTabs";
import { getMobileTabPanelId } from "@/sections/project-archive/projectArchiveMobileIds";
import { ProjectExplorer } from "@/sections/project-archive/ProjectExplorer";
import { ProjectQuickOverview } from "@/sections/project-archive/ProjectQuickOverview";
import type { ProjectPublic } from "@/types/project";
import {
  deriveCategoryOptions,
  deriveTechnologyOptions,
  EMPTY_PROJECT_ARCHIVE_FILTERS,
  filterArchiveProjects,
} from "@/utils/projectArchiveFilters";
import { responsibilitiesForArchiveProject } from "@/utils/projectArchiveContributions";
import styles from "./ProjectArchivePage.module.css";

export function ProjectArchivePage() {
  const { projects, query: projectsQuery, isLoadError } = useResolvedProjectList("archive");
  const isDesktop = useMediaQuery("(min-width: 768px)", true);

  const [filters, setFilters] = useState(EMPTY_PROJECT_ARCHIVE_FILTERS);
  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(false);
  const [mobileFilterOverlayOpen, setMobileFilterOverlayOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<ProjectArchiveMobileTab>("projects");

  const mobileFilterButtonRef = useRef<HTMLButtonElement>(null);

  const technologyOptions = useMemo(() => deriveTechnologyOptions(projects), [projects]);
  const categoryOptions = useMemo(() => deriveCategoryOptions(projects), [projects]);

  const filteredProjects = useMemo(
    () => filterArchiveProjects(projects, filters),
    [projects, filters],
  );

  const { selectedId, selected, selectProject } = useArchiveProjectSelection(filteredProjects);

  const journeyQuery = usePortfolioSnapshot({
    select: (snapshot) => snapshot.content.journey,
  });

  const contributionBullets = useMemo(
    () => responsibilitiesForArchiveProject(journeyQuery.data, selectedId ?? ""),
    [journeyQuery.data, selectedId],
  );

  const handleSelectProject = useCallback(
    (projectId: string) => {
      selectProject(projectId);
      setMobileFilterOverlayOpen(false);
      setMobileTab("overview");
    },
    [selectProject],
  );

  const closeMobileFilterOverlay = useCallback(() => {
    setMobileFilterOverlayOpen(false);
    mobileFilterButtonRef.current?.focus();
  }, []);

  const isOfflineFallback = isLoadError;
  const isInitialLoad = projectsQuery.isPending && !projectsQuery.isError && projects.length === 0;

  const showEmptyArchive = projectsQuery.isSuccess && projects.length === 0;
  const showWorkspace = !showEmptyArchive;

  const showFilteredEmpty = projects.length > 0 && filteredProjects.length === 0;

  const handleBackToProjects = () => {
    setMobileTab("projects");
    document.getElementById("archive-project-explorer")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "nearest",
    });
  };

  return (
    <div id="projects" className={styles.archiveSurface}>
      <Container width="wide" className={styles.page}>
      <header className={styles.intro}>
        <p className="type-section-eyebrow type-section-eyebrow--work">Projects</p>
        <h1 className="type-h1">Project Archive</h1>
        <p className="type-body type-section-lead">
          Explore projects from the portfolio. Selection is reflected in the URL for sharing and
          refresh.
        </p>
        {isOfflineFallback ? (
          <ProjectDataPreviewNotice
            onRetry={() => void projectsQuery.refetch()}
            detail={projectsQuery.error?.message}
          />
        ) : null}
      </header>

      {showEmptyArchive ? (
        <EmptyState title="No projects" message="Published projects will appear here." />
      ) : null}

      {showWorkspace ? (
        <div
          className={styles.workspace}
          aria-busy={isInitialLoad || undefined}
          aria-label={isInitialLoad ? "Loading projects" : undefined}
        >
          {isInitialLoad ? (
            <WorkspaceLoadingSkeleton isDesktop={isDesktop} />
          ) : isDesktop ? (
            <div className={styles.desktopLayout}>
              <div id="archive-project-explorer" className={styles.desktopExplorerColumn}>
                <ProjectExplorer
                  filteredProjects={filteredProjects}
                  selectedId={selectedId}
                  onSelectProject={selectProject}
                  filters={filters}
                  onFiltersChange={setFilters}
                  technologyOptions={technologyOptions}
                  categoryOptions={categoryOptions}
                  filterMode="inline"
                  filtersOpen={desktopFiltersOpen}
                  onFilterButtonClick={() => setDesktopFiltersOpen((open) => !open)}
                  layout="desktop"
                  listScrollClassName={styles.archiveScrollRegion}
                />
              </div>
              <ArchiveOverviewPane
                showFilteredEmpty={showFilteredEmpty}
                selected={selected}
                contributionBullets={contributionBullets}
                scrollClassName={styles.archiveScrollRegion}
                onBackToProjects={handleBackToProjects}
              />
            </div>
          ) : (
            <div className={styles.mobileLayout}>
              <ProjectArchiveMobileTabs activeTab={mobileTab} onTabChange={setMobileTab} />
              <ProjectArchiveMobileFilterOverlay
                open={mobileFilterOverlayOpen}
                onClose={closeMobileFilterOverlay}
                filters={filters}
                onFiltersChange={setFilters}
                technologyOptions={technologyOptions}
                categoryOptions={categoryOptions}
                matchCount={filteredProjects.length}
                filterButtonRef={mobileFilterButtonRef}
              />

              <div
                id={getMobileTabPanelId("projects")}
                role="tabpanel"
                aria-labelledby="archive-mobile-tab-projects"
                className={`${styles.mobilePanel} ${mobileTab !== "projects" ? styles.mobilePanelHidden : ""}`}
                hidden={mobileTab !== "projects"}
              >
                <ProjectExplorer
                  filteredProjects={filteredProjects}
                  selectedId={selectedId}
                  onSelectProject={handleSelectProject}
                  filters={filters}
                  onFiltersChange={setFilters}
                  technologyOptions={technologyOptions}
                  categoryOptions={categoryOptions}
                  filterMode="overlay"
                  filtersOpen={mobileFilterOverlayOpen}
                  onFilterButtonClick={() => setMobileFilterOverlayOpen((open) => !open)}
                  filterButtonRef={mobileFilterButtonRef}
                  layout="mobile"
                />
              </div>

              <div
                id={getMobileTabPanelId("overview")}
                role="tabpanel"
                aria-labelledby="archive-mobile-tab-overview"
                className={`${styles.mobilePanel} ${mobileTab !== "overview" ? styles.mobilePanelHidden : ""}`}
                hidden={mobileTab !== "overview"}
              >
                <ArchiveOverviewPane
                  showFilteredEmpty={showFilteredEmpty}
                  selected={selected}
                  contributionBullets={contributionBullets}
                  onBackToProjects={handleBackToProjects}
                />
              </div>
            </div>
          )}
        </div>
      ) : null}
      </Container>
    </div>
  );
}

type ArchiveOverviewPaneProps = {
  showFilteredEmpty: boolean;
  selected: ProjectPublic | null;
  contributionBullets: string[];
  scrollClassName?: string;
  onBackToProjects?: () => void;
};

function ArchiveOverviewPane({
  showFilteredEmpty,
  selected,
  contributionBullets,
  scrollClassName,
  onBackToProjects,
}: ArchiveOverviewPaneProps) {
  const overviewScrollRef = useRef<HTMLDivElement>(null);
  const scrollClasses = scrollClassName
    ? `${styles.overviewScroll} ${scrollClassName}`
    : undefined;
  const selectedProjectId = selected?.project_id ?? null;

  useEffect(() => {
    if (!scrollClasses || !selectedProjectId) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    overviewScrollRef.current?.scrollTo({
      top: 0,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }, [scrollClasses, selectedProjectId]);

  return (
    <section className={styles.overviewPane} aria-labelledby="archive-overview-label">
      <h2 id="archive-overview-label" className="sr-only">
        Quick overview
      </h2>
      <div ref={overviewScrollRef} className={scrollClasses}>
        {showFilteredEmpty ? (
          <EmptyState
            title="No matching projects"
            message="No projects match your selected filters."
          />
        ) : selected ? (
          <ProjectQuickOverview
            project={selected}
            contributionBullets={contributionBullets}
            onBackToProjects={onBackToProjects}
          />
        ) : (
          <EmptyState title="No project selected" message="Choose a project from the explorer." />
        )}
      </div>
    </section>
  );
}

function WorkspaceLoadingSkeleton({ isDesktop }: { isDesktop: boolean }) {
  return isDesktop ? (
    <div className={styles.desktopLayout}>
      <div className={styles.explorerSkeleton}>
        <Skeleton variant="text" className={styles.skeletonLine} />
        <Skeleton variant="text" className={styles.skeletonLine} />
        <Skeleton variant="text" className={styles.skeletonLine} />
      </div>
      <OverviewLoadingSkeleton />
    </div>
  ) : (
    <div className={styles.mobileLayout}>
      <Skeleton variant="text" className={styles.skeletonLine} />
      <Skeleton variant="text" className={styles.skeletonLine} />
    </div>
  );
}

function OverviewLoadingSkeleton() {
  return (
    <div className={styles.overviewSkeleton}>
      <Skeleton variant="text" className={styles.skeletonTitle} />
      <Skeleton variant="text" className={styles.skeletonLine} />
      <Skeleton variant="text" className={styles.skeletonLine} />
      <Skeleton variant="text" className={styles.skeletonLineShort} />
    </div>
  );
}