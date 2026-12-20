# Responsive layout QA (Dec 2025)

Screenshots and notes from the site-wide horizontal gutter and overflow audit.

## Screenshots

| File | Viewport | Route | Notes |
|------|----------|-------|--------|
| `portfolio-mobile-390-light-profile.png` | 390×844 | `/` hero | Light mode, header + hero |
| `portfolio-mobile-390-light-profile-section.png` | 390×844 | `/#profile` | Section headings + identity card |
| `portfolio-macbook-1280-light-contact.png` | 1280×800 | `/#contact` | Desktop nav + contact band |
| `projects-macbook-1280-light.png` | 1280×800 | `/projects` | Archive workspace |

## Programmatic checks

- `document.documentElement.scrollWidth === clientWidth` at **390px** and **1280px** on `/` and `/projects` (no document-level horizontal overflow).
- Section heading left edges match `--gutter` (20px mobile, 48px at 1280px) for Profile, Journey, Work, Beyond, and Contact.

## Corrections (summary)

See project report in the PR/chat: full-bleed sections no longer use `width: calc(100% + 2 * var(--gutter))` without a page gutter; portfolio `.page` now establishes the gutter anchor; duplicate `.inner` horizontal padding removed from Profile, Journey, and Featured Work.