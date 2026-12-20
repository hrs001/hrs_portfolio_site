import { cn } from "@/utils/cn";
import styles from "./ProjectArchiveMobileTabs.module.css";

export type ProjectArchiveMobileTab = "projects" | "overview";

type ProjectArchiveMobileTabsProps = {
  activeTab: ProjectArchiveMobileTab;
  onTabChange: (tab: ProjectArchiveMobileTab) => void;
};

const TAB_IDS = {
  projects: "archive-mobile-tab-projects",
  overview: "archive-mobile-tab-overview",
} as const;

const PANEL_IDS = {
  projects: "archive-mobile-panel-projects",
  overview: "archive-mobile-panel-overview",
} as const;

export function ProjectArchiveMobileTabs({ activeTab, onTabChange }: ProjectArchiveMobileTabsProps) {
  return (
    <div
      className={styles.tabBar}
      role="tablist"
      aria-label="Project archive views"
    >
      <button
        type="button"
        role="tab"
        id={TAB_IDS.projects}
        className={cn(styles.tab, activeTab === "projects" && styles.tabActive)}
        aria-selected={activeTab === "projects"}
        aria-controls={PANEL_IDS.projects}
        onClick={() => onTabChange("projects")}
      >
        Projects
      </button>
      <button
        type="button"
        role="tab"
        id={TAB_IDS.overview}
        className={cn(styles.tab, activeTab === "overview" && styles.tabActive)}
        aria-selected={activeTab === "overview"}
        aria-controls={PANEL_IDS.overview}
        onClick={() => onTabChange("overview")}
      >
        Overview
      </button>
    </div>
  );
}