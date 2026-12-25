# HERO SECTION AUDIT — Avinya Diagnostics homepage

**Date:** 25 December 2026
**URL audited:** https://ethernet-guests-geographic-montreal.trycloudflare.com/ (Cloudflare quick tunnel → local Vite dev server, `npm run dev` :5173 + PHP API :8000)
**Method:** `agent-browser` 0.27.0 (headless Chrome) — viewport captures + DOM measurements
**Before screenshots:** `docs/qa/hero-before/{desktop-1440,laptop-1280,tablet-768,mobile-390}.png`

## 1. Where it lives

- Component: `src/pages/public/HomePage.jsx:117-232` (`<section className="hero">`).
- Styles: `src/styles/extra.css:406-1075` plus base tokens in `src/styles/app.css` (brand palette: orange `#f26b0f`, blue `#0b4ea2`, green `#3a9d32`, navy `#0b1c3f`).
- Images: `public/images/diagnostics/sample-collection-tube.jpg` (main, 966×543), `sample-collection-prep.jpg` (overlapping thumbnail + lower section).

## 2. Current content

| Element | Current value |
|---|---|
| Eyebrow | "Pathology & Diagnostic Laboratory" with pulsing dot |
| H1 | "Precision in every diagnosis, *from booking to report.*" (em italic gradient) |
| Lead | "Avinya Diagnostics is a modern pathology laboratory appointment and sample tracking platform. Choose your tests or a health checkup package, pick a test center and collection slot, and follow every stage online." |
| Search | Hero search form ("Search lab tests — e.g. CBC, HbA1c, Thyroid") + Search Tests button + Popular chips (CBC, HbA1c, Thyroid, Lipid Profile) |
| CTAs | "Book Appointment" → `/book` (btn-light), "Track Appointment" → `/track` (btn-hero-ghost) |
| Trust tiles | 4 tiles: Online booking / Home collection / Live tracking / Secure reports |
| Right visual | Collage: main image + "Illustrative visual" tag + "Secure report downloads" pill; overlapping thumbnail; floating "Every step, clearly tracked" 4-step card with "10-stage workflow · N test centers" (from `/public/meta`) and Track button; disclaimer "Illustrative scenes — not photographs of an actual Avinya Diagnostics facility." |

## 3. Visual & layout observations

- **Background:** deep navy gradient with radial orange/blue/green glows, grid overlay (`::before`), decorative ring (`::after`). Busy and dark; not the clean, premium healthcare look requested.
- **Layout:** 2-column grid (`hero-grid`). Left copy column dense with 7 stacked blocks (eyebrow, H1, lead, search, chips, 2 CTAs, 4 trust tiles); right column is a 3-layer collage that visually competes with the copy.
- **Typography:** H1 58.4px @1440, 56.32 @1280, 37.6 @768, 35.88 @390 — large but wraps to 3 lines ("Precision in every / diagnosis, from / booking to report.").
- **Imagery:** current main image is the "showing sample tube after draw" frame; thumbnail is "prep" frame. Both are labelled illustrative. CTA hierarchy is orange "Search Tests" button inside the search box (competing primary action) vs light "Book Appointment" button.
- **Spacing/alignment:** dense — small vertical gaps; the trust tiles sit close to the fold; the floating track card overlaps the main image and thumbnail at desktop; on mobile the card stacks after the images.
- **Navbar relationship:** white header above dark hero; hero starts immediately below (~70px header bar + 34px top bar). No gap issue observed.
- **Animations:** only `heroPulse` dot animation (`extra.css:488-491`) and generic hover transitions. No entrance animations, no reduced-motion handling for hero. No GSAP installed.
- **Responsive:** no horizontal overflow at 1440/1280/768/390 (`scrollWidth == innerWidth` at each). Mobile stacks copy → visual.
- **Console:** no errors; only Vite dev connection + React DevTools info logs.

## 4. Gaps vs brief §7

| Requirement | Current | Gap |
|---|---|---|
| H1 "Quality Diagnostics. Right at Your Doorstep." | Different copy | Rewrite |
| Supporting text per brief | Different copy | Rewrite |
| CTAs "Book a Test" / "Explore Tests" | "Book Appointment" / "Track Appointment" + hero search primary | Replace |
| Service indicator "Convenient Home Sample Collection" | Trust tile "Home collection" | Add explicit indicator |
| Premium, clean composition | Dark gradient collage, dense | Redesign |
| Indian home blood-collection hero photo, not reused elsewhere | Existing storyboard crops used across pages | New dedicated crop used only in hero; free `draw` frame from other pages |
| Lightweight animations + reduced motion | Pulse only, no reduced-motion guard | Add reveal/stagger/float with `prefers-reduced-motion` |
| No centre references | "N test centers" in floating card | Remove with multi-centre removal |

## 5. Plan
See `IMPLEMENTATION_PLAN.md` Phase 7. After-state evidence will be stored in `HERO_SECTION_QA_REPORT.md` and `docs/qa/hero-after/`.
