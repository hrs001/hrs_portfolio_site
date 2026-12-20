# Final responsive verification report

**Date:** 2025-12-21  
**Scope:** Layout/gutter/overflow only — **no CSS changes** in this pass.  
**App:** `http://localhost:5173` (dev)

## Overall result: **PASS**

## Programmatic matrix (`/` portfolio)

Criteria per viewport × theme: `scrollWidth === clientWidth`; section headings (Profile, Journey, Work, Beyond, Contact) share one left edge with header brand; Contact band full-bleed; Featured Projects strip scrolls internally without document overflow.

| Width | `--gutter` | Light | Dark |
|------:|-----------:|:-----:|:----:|
| 375 | 20px | PASS | PASS |
| 390 | 20px | PASS | PASS |
| 430 | 20px | PASS | PASS |
| 768 | 32px | PASS | PASS |
| 1024 | 48px | PASS | PASS |
| 1280 | 48px | PASS | PASS |
| 1440 | 48px | PASS | PASS |

At **1440px**, content is centered on `--width-wide` (1280px); heading/brand left offset is **128px** ( `(1440−1280)/2 + 48` ), aligned with each other — expected, not double padding.

## Programmatic matrix (`/projects`)

| Width | Light | Dark | Notes |
|------:|:-----:|:----:|-------|
| 375–430 | PASS | PASS | Mobile Overview tab: ink card `left: 20`, `right ≤ viewport` |
| 768+ | PASS | PASS | Desktop split; overview card within pane |

## Checklist

| # | Criterion | Result |
|---|-----------|--------|
| 1 | No unintended horizontal scrolling | PASS all widths/themes on `/` and `/projects` |
| 2 | Consistent gutters | PASS (`--gutter`: 20 / 32 / 48 by breakpoint) |
| 3 | Section heading alignment | PASS (single shared left edge per viewport) |
| 4 | No double padding | PASS (page gutter + container only; removed legacy `.inner` gutter) |
| 5 | Full-bleed backgrounds | PASS (`#contact` edge-to-edge; Beyond/Contact charcoal) |
| 6 | Featured carousel internal scroll | PASS (`strip.scrollWidth > clientWidth`, `docOverflow === 0`) |
| 7 | Contact form + Project Archive fit | PASS (fields and ink card within viewport) |
| 8 | Clipping / overlap / wrapping | PASS (placeholder `{{ }}` text wraps; no layout defects observed) |

## Build & tests

- `npm run lint` — PASS  
- `npm run build` — PASS  
- `pytest` (backend) — **22 passed**

## Screenshots (this pass)

| File | Viewport | Theme | Route / focus |
|------|----------|-------|----------------|
| `portfolio-mobile-390-light-profile.png` | 390 | Light | Hero |
| `portfolio-mobile-390-light-profile-section.png` | 390 | Light | Profile |
| `portfolio-mobile-390-dark-contact.png` | 390 | Dark | Contact form |
| `portfolio-tablet-768-light-profile.png` | 768 | Light | Profile + nav |
| `portfolio-macbook-1280-light-contact.png` | 1280 | Light | Contact |
| `portfolio-1440-dark-profile.png` | 1440 | Dark | Profile |
| `projects-macbook-1280-light.png` | 1280 | Light | Archive |
| `projects-macbook-1280-dark.png` | 1280 | Dark | Archive |
| `projects-mobile-390-dark-overview.png` | 390 | Dark | Overview tab + ink card |

Earlier QA captures in this folder remain for regression comparison.