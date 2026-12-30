# Design System

**Status:** Phase 3 implemented — CSS Modules + global tokens (no Tailwind).

## Creative direction

**Warm Creative Studio × Botanical/Earthy Editorial** — warm ivory surfaces, ink text, restrained geometry, section accent colours. No generic botanical illustration stock.

## Themes

| Mode | Behaviour |
| --- | --- |
| Light | Default when no saved preference; ivory page background, ink text |
| Dark | Warm charcoal surfaces, warm off-white text; accents adapted for contrast |

Implementation: `html.dark` class + `data-theme` on `document.documentElement`.

### Persistence (approved)

1. Default **light** when no manual save (OS appearance is **not** used).
2. `localStorage` key `hrs-portfolio-theme`, then `sessionStorage` fallback.
3. No persistence if both unavailable; switching still works for the session.
4. No live OS sync during a visit; no cross-tab sync.
5. Instant toggle (no colour/icon animation).
6. Flash prevention: `public/theme-init.js` in `index.html` before paint; React `theme.ts` uses the same rules.

## Typography

| Role | Family |
| --- | --- |
| Editorial (headings, titles, metrics, quotes) | Playfair Display (500–700) |
| Technical (body, UI, nav, labels, forms) | JetBrains Mono (400–600) |

Self-hosted WOFF2 under `frontend/src/assets/fonts/`, `font-display: swap`, system fallbacks in `--font-family-*`.

### Scale (responsive)

Hero 56–72px, H1 44–52px, H2 32–40px, H3 24–28px, H4 20px, body 16–18px, secondary 14px, metadata 12–13px. See `typography.css` and [`DESIGN_TOKENS.md`](./DESIGN_TOKENS.md).

## Icons

Lucide React for UI; sizes 16–48px via `--icon-*` tokens.

## Layout

`Container` widths: reading / standard / wide. Fixed `SiteHeader` on both routes.

## Motion

Respect `prefers-reduced-motion` globally (`global.css` + component modules). No Motion library in Phase 3.

## Accessibility

WCAG 2.2 AA target: focus-visible, 44px touch targets, semantic HTML, skip link, screen reader labels on icon controls.

## UI primitives (Phase 3)

Located in `frontend/src/components/ui/`: Button, IconButton, Card, Badge, Input, Label, FilterChip, Divider, Skeleton, EmptyState, ErrorState, Modal.

## Assets

`frontend/src/assets/{fonts,icons,illustrations,images,logos}/`

## Related docs

- [`DESIGN_TOKENS.md`](./DESIGN_TOKENS.md)
- [`COMPONENT_GUIDELINES.md`](./COMPONENT_GUIDELINES.md)