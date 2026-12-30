# Design Tokens

Implementation reference for `frontend/src/styles/`. Phase 3 uses **CSS custom properties** only (no Tailwind).

## Layering

| Layer | File | Purpose |
| --- | --- | --- |
| Primitive | `tokens/primitives.css` | Raw palette, spacing, radii, type scale, breakpoints reference |
| Semantic | `tokens/semantic.css` | Page/surface/text/border/accent and section identities; light + `.dark` |
| Component | `tokens/components.css` | Button, card, input, badge, skeleton, modal tokens referencing semantic |

Component CSS Modules should prefer **semantic** or **component** tokens, not raw primitives, unless defining a new system token.

## Colour primitives

| Token | Hex |
| --- | --- |
| `--primitive-ivory` | `#F8F5EE` |
| `--primitive-terracotta` | `#D97757` |
| `--primitive-sage` | `#829477` |
| `--primitive-dusty-blue` | `#91A9B9` |
| `--primitive-lavender` | `#C2A9C9` |
| `--primitive-butter` | `#E6C77C` |
| `--primitive-forest` | `#405B48` |
| `--primitive-ink` | `#292923` |

## Section accent semantics

| Token | Use |
| --- | --- |
| `--color-section-profile` | Profile (Terracotta) |
| `--color-section-projects` | Projects (Sage) |
| `--color-section-projects-alt` | Projects (Dusty Blue) |
| `--color-section-achievements` | Achievements (Butter) |
| `--color-section-technical` | Technical (Lavender) |
| `--color-section-technical-alt` | Technical (Forest) |

Badge `accent` variants map to these tokens.

## Level-2 surfaces (Phase 4.8)

Tinted editorial panels on the Ivory page canvas. Each pair includes a border token.

| Token | Border |
| --- | --- |
| `--surface-profile`, `--surface-profile-soft` | `--surface-border-profile` |
| `--surface-projects` | `--surface-border-projects` |
| `--surface-projects-alt` | `--surface-border-projects-alt` |
| `--surface-achievements` | `--surface-border-achievements` |
| `--surface-technical`, `--surface-forest` | `--surface-border-technical` |
| `--surface-neutral` | `--color-border-subtle` |

Dark theme redefines the same tokens via `color-mix` against `--color-bg-page`.

## Spacing scale (4px base)

`--space-1` (4px) through `--space-8` (96px): 4, 8, 16, 24, 32, 48, 64, 96.

## Layout

| Token | Value |
| --- | --- |
| `--width-reading` | 760px |
| `--width-standard` | 1100px |
| `--width-wide` | 1280px |
| `--gutter` | 20px → 32px (tablet) → 48px (desktop) |
| `--header-height` | 64px |

## Breakpoints (use in CSS Modules)

| Range | Width |
| --- | --- |
| Small mobile | &lt; 480px |
| Mobile | 480–767px |
| Tablet | 768–1023px |
| Small desktop | 1024–1279px |
| Large desktop | ≥ 1280px |

## Typography

**Families:** `--font-family-display` (Playfair Display) for headings, titles, and metrics; `--font-family-body` / `--font-family-mono` (JetBrains Mono) for body, UI, labels, and forms.

### Type scale (six styles)

| Token | Utility | Role |
| --- | --- | --- |
| `--type-display` | `.type-display` / `.type-hero` | Hero name only (40–64px clamp) |
| `--type-heading` | `.type-heading` / `.type-h1`–`.type-h4` | All other headings (20px fixed) |
| `--type-body` | `.type-body` | Body copy (15–16px) |
| `--type-label` | `.type-label` | Eyebrows, metadata (11–12px mono) |
| `--type-interactive` | `.type-interactive` / `.type-link` | Links, buttons, nav (14–15px) |
| `--type-technical` | `.type-technical` | Terminal/system (12–13px mono) |

Spacing rhythm: `--gap-eyebrow-heading`, `--gap-heading-desc`, `--gap-desc-content`, `--gap-related`, `--gap-major`, `--section-padding-y` (mobile), `--section-padding-y-desktop`.

## Typography classes

See `typography.css` for `.type-section-intro`, `.type-label--profile|journey|work|beyond`, and legacy aliases.

## Extending

1. Add primitive only for a new raw value.
2. Map meaning in semantic layer (including `.dark`).
3. Reference from component tokens or module CSS.
4. Update this file and `DESIGN_SYSTEM.md`.