export const queryKeys = {
  portfolioSnapshot: ["portfolio-snapshot"] as const,
  navigation: ["navigation"] as const,
  hero: ["hero"] as const,
  profileOverview: ["profile", "overview"] as const,
  profileConnections: ["profile", "connections"] as const,
  featuredWork: ["featured-work"] as const,
  journey: ["journey"] as const,
  beyond: ["beyond"] as const,
  projects: (scope: "archive" | "featured") => ["projects", scope] as const,
  projectDetail: (projectId: string) => ["projects", "detail", projectId] as const,
};