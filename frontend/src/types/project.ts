/** Project Archive — GET /api/v1/projects (list + detail share `ProjectPublic`). */

export type ProjectPublic = {
  project_id: string;
  title: string;
  short_description: string;
  categories: string[];
  technologies: string[];
  archive_sort_order: number;
  featured: boolean;
  featured_sort_order: number | null;
  year: number | null;
  thumbnail_url: string | null;
  overview: string | null;
  objectives: string[];
  key_features: string[];
  outcomes: string[];
  github_url: string | null;
  demo_url: string | null;
  problem_statement: string | null;
};

export type ProjectListResponse = {
  items: ProjectPublic[];
};

/** @deprecated Use `ProjectPublic` — kept for Journey / explorer call sites. */
export type ProjectSummary = ProjectPublic;

/** Featured Work fixture rows — same contract as API `ProjectPublic`. */
export type ProjectDetail = ProjectPublic;