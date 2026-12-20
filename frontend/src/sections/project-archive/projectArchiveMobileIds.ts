import type { ProjectArchiveMobileTab } from "@/sections/project-archive/ProjectArchiveMobileTabs";

const PANEL_IDS: Record<ProjectArchiveMobileTab, string> = {
  projects: "archive-mobile-panel-projects",
  overview: "archive-mobile-panel-overview",
};

export function getMobileTabPanelId(tab: ProjectArchiveMobileTab): string {
  return PANEL_IDS[tab];
}