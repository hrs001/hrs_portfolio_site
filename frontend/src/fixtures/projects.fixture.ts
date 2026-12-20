import type { ProjectListResponse, ProjectPublic } from "@/types/project";

/** Placeholder projects — offline / loading fallback; archive order matches backend snapshot. */

const projectItems: ProjectPublic[] = [
  {
    project_id: "proj-fixture-01",
    title: "{{ Project Alpha }}",
    short_description: "{{ Short description for project alpha. }}",
    overview: "{{ Expanded project overview placeholder (Sheets: summary). }}",
    problem_statement: "{{ Problem statement placeholder. }}",
    github_url: "https://github.com/example/placeholder",
    demo_url: "https://example.com/demo-placeholder",
    featured: true,
    year: 2025,
    categories: ["{{ category }}"],
    technologies: ["TypeScript", "Python", "{{ tool }}"],
    thumbnail_url: null,
    archive_sort_order: 10,
    featured_sort_order: 1,
    objectives: ["{{ Objective placeholder }}"],
    key_features: ["{{ Key feature placeholder }}"],
    outcomes: ["{{ Measurable outcome placeholder }}"],
  },
  {
    project_id: "proj-fixture-03",
    title: "{{ Project Gamma }}",
    short_description: "{{ Short description for featured project gamma. }}",
    overview: "{{ Summary for project gamma. }}",
    problem_statement: null,
    github_url: "https://github.com/example/gamma-placeholder",
    demo_url: null,
    featured: true,
    year: 2025,
    categories: ["{{ category }}"],
    technologies: ["Vite", "TypeScript"],
    thumbnail_url: null,
    archive_sort_order: 15,
    featured_sort_order: 3,
    objectives: [],
    key_features: [],
    outcomes: [],
  },
  {
    project_id: "proj-fixture-02",
    title: "{{ Project Beta }}",
    short_description: "{{ Short description for project beta. }}",
    overview: "{{ Expanded summary for project beta. }}",
    problem_statement: null,
    github_url: null,
    demo_url: null,
    featured: false,
    year: 2024,
    categories: ["{{ category }}"],
    technologies: ["React", "FastAPI"],
    thumbnail_url: null,
    archive_sort_order: 20,
    featured_sort_order: 2,
    objectives: [],
    key_features: [],
    outcomes: [],
  },
];

function sortByArchive(a: ProjectPublic, b: ProjectPublic): number {
  return (
    a.archive_sort_order - b.archive_sort_order ||
    a.title.localeCompare(b.title) ||
    a.project_id.localeCompare(b.project_id)
  );
}

function sortByFeatured(a: ProjectPublic, b: ProjectPublic): number {
  const orderA = a.featured_sort_order ?? 10_000;
  const orderB = b.featured_sort_order ?? 10_000;
  return orderA - orderB || a.title.localeCompare(b.title) || a.project_id.localeCompare(b.project_id);
}

export const projectsListFixture: ProjectListResponse = {
  items: [...projectItems].sort(sortByArchive),
};

/** Offline / loading placeholder for `GET /projects?featured=true` (backend featured order). */
export const projectsFeaturedListFixture: ProjectListResponse = {
  items: [...projectItems].filter((project) => project.featured).sort(sortByFeatured),
};