# Charcoal + Orange + Cream + Ivory — Colour System

Human-readable reference for the portfolio frontend.  
**Implementation source:** edit CSS variables in:

1. `frontend/src/styles/tokens/primitives.css` — fixed hex palette only  
2. `frontend/src/styles/tokens/semantic.css` — theme roles (`:root` / `:root.dark`)  
3. `frontend/src/styles/tokens/components.css` — buttons, inputs, badges, cards, skeletons  
4. `frontend/src/styles/typography.css` — text role classes (`.type-*`)

Component CSS modules should consume semantic/component tokens, not hex values.

---

## A. Primary palette

| Name | Hex | Purpose | Restrictions |
|------|-----|---------|--------------|
| Charcoal | `#292524` | Light Mode primary text on Ivory canvas; Dark Mode page background | Not interchangeable with Ink |
| **Ink** | **`#292923`** | **Light Mode major content card backgrounds only** | Do not use for Dark Mode page or card fills |
| Orange | `#F97316` | Brand accent, primary buttons, focus, timeline markers | Do not use for long body copy |
| Cream | `#F5E6CC` | Text on Ink cards (light); Dark Mode primary text on canvas | Also utility Cream surfaces (`--color-bg-surface`) |
| Ivory | `#F8F5EE` | Light Mode page background only | Page canvas, hero scrims |

---

## B. Supporting palette

| Name | Hex | Purpose |
|------|-----|---------|
| Deep Charcoal | `#1C1917` | Dark Mode standard surfaces (cards/panels) |
| Lighter Charcoal | `#57504C` | Light Mode secondary text; Dark Mode borders |
| Darker Cream | `#DCC7A7` | Dark Mode secondary / metadata text |
| Warm White | `#FFF9F0` | Light Mode elevated surfaces (inputs, tabs, icon buttons hover) |
| Soft Border | `#DED1BE` | Light Mode borders and dividers |
| Lighter Orange | `#FDBA74` | Dark Mode links, metrics, accent text |
| Darker Orange | `#C2410C` | Light Mode links, metrics, accent text |
| Dark Surface | `#35302D` | Dark Mode major content card backgrounds; elevated utility surfaces |

---

## C. Typography colour reference

| Typography role | CSS class / usage | Light Mode token | Dark Mode token |
|-----------------|-------------------|------------------|-----------------|
| Display / Hero name | `.type-display`, `.type-hero` | `--color-text-primary` | `--color-text-primary` |
| H1 / H2 / H3 | `.type-heading`, `.type-h*` | `--color-text-primary` | `--color-text-primary` |
| Primary body | `.type-body` | `--color-text-primary` | `--color-text-primary` |
| Secondary body | `.type-secondary`, module overrides | `--color-text-secondary` | `--color-text-secondary` |
| Description | `.intro`, `.description` patterns | `--color-text-description` | `--color-text-description` |
| Eyebrow / Labels | `.type-label`, `.type-section-eyebrow` | `--color-text-eyebrow` | `--color-text-eyebrow` |
| Metadata | `.type-metadata` | `--color-text-muted` | `--color-text-muted` |
| Interactive text | `.type-interactive` | `--color-text-interactive` | `--color-text-interactive` |
| Links | `.type-link`, `a` (global) | `--color-link` | `--color-link` |
| Hovered links | `a:hover`, `.type-link:hover` | `--color-link-hover` | `--color-link-hover` |
| Technical text | `.type-technical` | `--color-text-technical` | `--color-text-technical` |
| Important emphasis | `<em>` in philosophy, etc. | `--color-text-emphasis` | `--color-text-emphasis` |
| Achievement metrics | `.rank`, `.metric`, `.titleMetric` | `--color-text-metric` | `--color-text-metric` |
| Timeline dates / metadata | `.durationInline` | `--color-timeline-metadata` | `--color-timeline-metadata` |

Section-specific eyebrow modifiers (`type-label--profile`, etc.) all resolve to `--color-text-eyebrow`.

### Text on major content cards (`--surface-major-card`)

Used inside Profile columns, featured project cards, reading cards, interest tiles, etc. **Not** used for page-level typography on Ivory.

| Role | Light (on Ink) | Dark (on Dark Surface) | Token |
|------|----------------|------------------------|-------|
| Headings | Cream | Cream | `--color-on-major-card` |
| Primary body | Cream | Cream | `--color-on-major-card` |
| Secondary / metadata | Darker Cream | Darker Cream | `--color-on-major-card-muted` |
| Links / emphasis | Lighter Orange | Lighter Orange | `--color-link-on-major-card`, `--color-emphasis-on-major-card` |
| Link hover | Orange | Orange | `--color-link-hover-on-major-card` |

---

## D. UI component colour reference

| Component | Light Mode | Dark Mode | Implementation token(s) | Notes |
|-----------|------------|-----------|---------------------------|-------|
| Global page background | Ivory | Charcoal | `--color-bg-page` | Body via `global.css` |
| Header bar | Ivory 90% + blur | Charcoal 90% + blur | `--color-canvas`, `--color-border-subtle` | `SiteHeader.module.css` |
| Header border | Soft Border | Lighter Charcoal | `--color-border-subtle` | |
| Brand link | Charcoal → link on hover | Cream → link on hover | `--color-text-primary`, `--color-text-link` | |
| Desktop nav | Charcoal | Cream | `--color-text-primary` | Hover: `--color-text-link` |
| Active nav | Darker Orange + underline | Lighter Orange + underline | `--color-text-link` | Router routes only |
| Mobile drawer | Warm White / Cream elevated | Dark Surface | `--color-bg-elevated` | |
| Theme toggle | Icon button tokens | same | `IconButton.module.css` | |
| Hero placeholder | Cream/Orange/ Ivory mixes | same tokens | `HeroSection.module.css` | Primitives via mix |
| Hero warm wash | Orange 10% | same | primitive orange mix | Decorative |
| Hero scrim | Page colour gradient | Page colour gradient | `--color-bg-page` mix | |
| Primary button | Orange bg, Charcoal text | same | `--button-primary-bg`, `--button-primary-fg` | Hover: `--button-primary-bg-hover` |
| Secondary button | Transparent, Charcoal text, Soft Border | Transparent, Cream, border | `--button-secondary-*` | |
| Tertiary button | Darker Orange text | Lighter Orange text | `--button-tertiary-fg` | |
| Icon button | Surface + subtle border | Elevated + border | `--color-bg-surface`, `--color-border-subtle` | Hover: `--color-bg-muted` |
| **Major content card** | **Ink** | **Dark Surface** | `--surface-major-card`, `--border-major-card` | Profile 3 columns, featured projects, reading & interest tiles |
| On-major-card text | Cream / Darker Cream | Cream / Darker Cream | `--color-on-major-card`, `--color-on-major-card-muted` | Scoped in card modules |
| Utility Cream panel | Cream | Deep Charcoal | `--color-bg-surface`, `--surface-panel` | Non-major containers |
| Elevated / input | Warm White | Dark Surface | `--color-bg-elevated` | Inputs, tabs, icon buttons |
| Profile identity / intro / activity | Ink (light) / Dark Surface (dark) | same | `--surface-identity` → `--surface-major-card` | Identical treatment |
| Connection strip (optional module) | Transparent + border | same | `--color-border-subtle` | `ConnectionStrip.module.css`; not mounted on Profile Overview |
| Social buttons | Elevated square | same | `--color-bg-elevated` | |
| Timeline rail / marker | Orange | Orange | `--color-timeline-rail`, `--color-timeline-marker` | |
| Coursework tags | Transparent + border | same | `--color-border-subtle` | |
| Skill tags (Technical Expertise, on major card) | Cream-tint on Ink | Cream-tint on Dark Surface | `--tag-on-major-card-*` | Hover: Orange bg + Cream text |
| Skill/coursework tags (elsewhere) | Tag tokens | Tag tokens | `--tag-bg`, `--tag-border` | Unchanged |
| Badges | Tag tokens | Tag tokens | `--badge-bg`, `--badge-fg`, `--badge-border` | Accent props use same border |
| Filter chips | Tag tokens; selected highlight | same | `--tag-bg-selected`, `--color-accent` border | |
| Featured project cards | Ink + major border | Dark Surface | `--card-bg` → `--surface-major-card` | On-card link tokens |
| Achievement metrics | Darker Orange | Lighter Orange | `--color-text-metric` | |
| Certification verify link | Link tokens | Link tokens | `--color-link` | |
| Philosophy quote accent | Orange accent | Orange accent | `--color-accent` | Left vertical rule |
| Philosophy quote panel | Hero dark scrim + warm wash | Hero dark scrim + warm wash | `PhilosophySection.module.css` | 105deg charcoal fade |
| Interest icons | Cream monochrome | Cream monochrome | `BeyondDock.module.css` | Lucide line icons |
| Beyond dock | Translucent Ink | Translucent Dark Surface | `BeyondDock.module.css` | Frosted content-sized dock |
| Book illustrations | Single cream cover | Single cream cover | `BeyondDock.module.css` | Shared SVG for every entry |
| Terminal window | Elevated + border; title bar orange tint | same | `--color-bg-elevated`, mixes | |
| Contact inputs | Warm White | Dark Surface | `--input-bg`, `--input-text`, `--input-border` | |
| Contact textarea | same as input | same | `--input-bg` in module | |
| Contact submit | Elevated surface | same | `--color-bg-elevated` | Not primary orange |
| Error messages | Darker Orange text + border | Lighter Orange | `--color-state-error-*` | No red |
| Success messages | Charcoal/Cream text + orange border + tint bg | cream text | `--color-state-success-*` | No green |
| Skeleton | Cream → Warm White shimmer | Deep → Dark Surface | `--skeleton-base`, `--skeleton-highlight` | |
| Empty state | Typography tokens | same | `.type-heading`, `.type-body` | Illustration SVG unchanged |
| Archive explorer row | Transparent | Transparent | Hover: muted mix | |
| Active archive row | Orange left bar + orange tint | same | `--color-accent` | |
| Mobile archive tabs | Muted bar; active elevated | same | `--color-bg-muted`, `--color-bg-elevated` | |
| Modal overlay (unused in routes) | Charcoal 45% | Deep 75% | `--modal-overlay` | `Modal.module.css` |

Legacy aliases (`--surface-identity`, `--color-section-*`) map to unified tokens for backwards compatibility; do not use them in new CSS.

---

## E. Interaction states

| State | Token(s) | Palette constraint |
|-------|----------|-------------------|
| Default text | `--color-text-primary` | Charcoal / Cream |
| Hover (links) | `--color-link-hover` | Orange |
| Hover (buttons primary) | `--button-primary-bg-hover` | Darker Orange (light), Lighter Orange (dark) |
| Hover (secondary) | `--color-bg-muted` | Cream / Deep Charcoal |
| Focus | `--color-focus` | Orange outline (global `global.css`) |
| Active nav | `--color-text-link` | Accent orange family |
| Selected tag/chip | `--tag-bg-selected` | Orange tint on surface |
| Selected archive row | `--color-accent` | Orange |
| Disabled | `opacity: 0.5–0.6` | On top of base colours |
| Loading | Spinner uses `currentColor` | Inherits button text |
| Error | `--color-state-error-text`, `--color-state-error-border`, optional `--color-state-error-bg` | Orange family only |
| Success | `--color-state-success-text`, `--color-state-success-border`, `--color-state-success-bg` | Orange + neutral text |

---

## F. Theme mapping

| Semantic token | Light (`:root`) | Dark (`:root.dark`) |
|----------------|-----------------|---------------------|
| `--color-bg-page` | Ivory | Charcoal |
| `--surface-major-card` | Ink (`#292923`) | Dark Surface (`#35302D`) |
| `--color-bg-surface` | Cream | Deep Charcoal |
| `--color-bg-elevated` | Warm White | Dark Surface |
| `--color-text-primary` | Charcoal | Cream |
| `--color-text-secondary` | Lighter Charcoal | Darker Cream |
| `--color-text-link` | Darker Orange | Lighter Orange |
| `--color-link-hover` | Orange | Orange |
| `--color-border-default` | Soft Border | Lighter Charcoal |
| `--color-bg-action` | Orange | Orange |
| `--color-text-on-accent` | Charcoal | Charcoal |

Toggle: `useTheme` applies `.dark` on `document.documentElement` (unchanged).

---

## G. Accessibility & contrast notes

Validated approximations (WCAG relative luminance):

| Pair | Ratio | AA normal |
|------|-------|-----------|
| Charcoal on Ivory | ~13.2:1 | Pass |
| Charcoal on Cream | ~11.5:1 | Pass |
| Lighter Charcoal on Ivory | ~4.9:1 | Pass |
| Cream on Charcoal | ~11.5:1 | Pass |
| Darker Cream on Charcoal | ~8.5:1 | Pass |
| Charcoal on Orange (primary button) | ~5.4:1 | Pass |
| Darker Orange on Ivory (links) | ~4.8:1 | Pass |
| Lighter Orange on Charcoal | ~9.0:1 | Pass |
| **Cream on Ink (major cards)** | **~11.9:1** | **Pass** |
| **Darker Cream on Ink** | **~8.9:1** | **Pass** |
| **Lighter Orange on Ink** | **~8.7:1** | **Pass** |

**Watch:** Orange as fill behind small Charcoal button text meets UI contrast; avoid Orange background for small Lighter Orange text in Dark Mode.

If a future token change fails contrast, adjust via approved mixes (e.g. Darker Orange text, deeper Cream surfaces) and update this section—do not add new hues.

---

## H. Components that do **not** use Ink

Keep existing utility mappings (`--tag-*`, `--input-*`, `--color-bg-elevated`, transparent timelines, etc.):

Buttons, badges, coursework tags, filter chips, inputs, textareas, header/navigation, timeline rails/markers, connection strip module (if used), terminal window, philosophy blocks (no card shell), project archive list rows, filters, mobile tabs, skeletons, empty states.

**Note:** Technical Expertise uses a major Ink/Dark Surface container; only those skill tags use `--tag-on-major-card-*`.

---

## I. Changing colours later

1. Update hex in `primitives.css` if the brand hex changes.  
2. Remap semantic roles in `semantic.css` (Light and Dark blocks).  
3. Update this document tables to match.  
4. Run `npm run lint` and `npm run build` in `frontend/`.  
5. Spot-check `/` and `/projects` in both themes.

Component files should rarely need edits if they already reference semantic tokens.