# Component Guidelines

How to classify React building blocks versus **sheet data records**.

**Styling (Phase 3):** UI primitives use **CSS Modules** + design tokens (`docs/DESIGN_TOKENS.md`). No Tailwind.

## Four concepts (do not conflate)

| Concept | What it is | Where |
| --- | --- | --- |
| **Reusable component** | React UI with props | `components/ui/` or `components/shared/` |
| **Section** | Portfolio-specific vertical region on `/` | `sections/portfolio/` |
| **Page** | One of **two** routes | `pages/` |
| **Data record** | Row(s) from API / Sheets | Not a React file; shapes in API + schema docs |

Sheets configure **instances** of components (content, visibility, order)—not new component types without code.

## Hierarchy

```
pages/          → PortfolioPage, ProjectArchivePage
sections/       → HeroSection, ProfileOverviewSection, …
components/layout/ → SiteHeader (fixed nav), shells
components/shared/ → ProjectCard, AchievementCard, ProjectDetailPanel, Modal, …
components/ui/  → Button, IconButton, Card, Badge, Input, FilterChip, Modal, states…
```

### 1. UI primitives (`components/ui/`)

**Implemented (Phase 3):** `Button` (primary/secondary/tertiary + loading), `IconButton`, `Card`, `Badge` (accent variants), `Input` + `Label`, `FilterChip`, `Divider`, `Skeleton`, `EmptyState`, `ErrorState`, `Modal`.

- No portfolio semantics, no `services/`, no sheet field names.
- Variants via props + CSS Module classes bound to component tokens.

### 2. Shared composites (`components/shared/`)

Reusable portfolio patterns—**implement once**:

| Component | Typical use |
| --- | --- |
| `HorizontalScroll` | Featured carousel strip (foundation) |
| `ProjectCard` | Featured carousel + references from archive |
| `AchievementCard` | Work & impact grid/list |
| `SectionHeading` | Section titles |
| `TimelineItem` | Journey lists |
| `TechnologyTag` | Skills and project stacks |
| `SocialLink` / `SocialLinks` | Contact & Connection (planned inventory; Beyond uses `ProfileLinkIcon` + link rows) |
| `MetricDisplay` | Impact metrics |
| `ResumeButton` | Contact resume library / profile API resume URL (planned) |
| `ConnectionStrip` | **Implemented** in `sections/portfolio/profile/` but **not mounted** on Profile Overview; reserved for reuse |
| `TerminalWindow` | Beyond closing block |
| `Modal` | Project full detail host |
| `ImageGallery` | Project screenshots |
| `ProjectDetailPanel` | Modal body sections (problem, approach, …) |
| `ContentState` | Loading / error / empty |

**Rules:**

- Props = structured data from parent; **never** fetch inside these components.
- Map API records in **sections** or **pages** (Archive) before passing props.

### 3. Layout (`components/layout/`)

**Implemented (Phase 3):** `SiteHeader` (fixed, mobile menu, Lucide icons), `ThemeToggle`, `Container`, `SkipLink`, `AppLayout`.

- `Modal` lives in `ui/` for reuse; project detail content remains Phase 7+.

- Nav labels/links driven by `useNavigation()` hook (published sections only).
- Route-aware: Projects → `/projects`.

### 4. Sections (`sections/portfolio/`)

| Section | Data source (implemented / planned) |
| --- | --- |
| `HeroSection` | `heroContentDevFixture` + env image; scroll to `#contact` |
| `ProfileOverviewSection` | `buildProfileOverviewData()` fixtures + env images |
| `FeaturedWorkSection` | `useResolvedProjectList("featured")` + `buildFeaturedWorkContent()` fixtures |
| `JourneySection` | `buildJourneyContent()` + published projects for previews |
| `BeyondProfessionalWorkSection` | `useBeyondContent()` |
| `ContactPortfolioSection` | `useBeyondContent()` + `useProfileConnections()` (availability) |

Sections orchestrate layout unique to that scroll region. Keep one-off markup here when it will not repeat.

### 5. Pages (`pages/`)

- **`PortfolioPage`** — composes header + sections in fixed order; omits unpublished sections.
- **`ProjectArchivePage`** — explorer + filters + `ProjectQuickOverview`; URL selection; desktop/mobile layouts (no archive modal).

Pages do not embed low-level card markup—delegate to shared components.

## When to extract vs keep local

| Extract to shared | Keep in section/page |
| --- | --- |
| Second consumer (e.g. `ProjectCard` on Portfolio and Archive) | Hero layout unique to first screen |
| Design system inventory (`ResumeButton`) | One-time wrapper spacing |
| Modal detail blocks reused in overlay | Archive two-panel grid shell |

## Google Sheets relationship

| Sheets control | Components do |
| --- | --- |
| `visibility_status` | Not rendered if absent from API |
| `display_order`, sort fields | Parent section orders children |
| `featured`, categories, tech | Props to `ProjectCard` |
| `component_type` | Section picks which shared component to mount |
| `config_json` | Parsed props subset—whitelisted keys only |

**Limitation:** New `component_type` requires new React component + backend allowlist + doc update.

## Data ownership

```text
Sheets → FastAPI (filter) → services/ → hooks/ → sections/pages → shared/ui
```

Anti-patterns:

- `ProjectCard` calling `getProjects()`
- Sheet column names imported in `Button.tsx`

## Project detail UX

**Archive (implemented):** `ProjectQuickOverview` — eight approved text field groups on `/projects`. No `/projects/:id` route.

**Shared (optional / legacy):** `ProjectDetailPanel` and `Modal` remain in `components/shared/` for reuse but are **not** mounted on the Archive page.

## Motion and a11y

- Motion variants in `utils/` or colocated with shared components.
- Respect `prefers-reduced-motion`.
- Carousel (featured projects): keyboard scroll / focus guidance when implemented.

## Files not to pre-create

Avoid empty stubs for every inventory item. Add files when that component’s design is approved.

## Cross-references

- [`FRONTEND_ARCHITECTURE.md`](./FRONTEND_ARCHITECTURE.md)
- [`WEBSITE_STRUCTURE.md`](./WEBSITE_STRUCTURE.md)
- [`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md)