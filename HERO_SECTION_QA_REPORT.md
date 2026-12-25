# HERO SECTION QA REPORT — Avinya Diagnostics homepage

**Date:** 25 December 2026
**URL tested:** https://ethernet-guests-geographic-montreal.trycloudflare.com/ (tunnel → local Vite dev server + PHP API)
**Tooling:** `agent-browser` 0.27.0 (headless Chrome) · screenshots + DOM measurements
**Before audit:** `HERO_SECTION_AUDIT.md` · **Before shots:** `docs/qa/hero-before/` · **After shots:** `docs/qa/hero-after/`

## 1. What changed

| | Before | After |
|---|---|---|
| Layout | Dense left column (eyebrow, H1, lead, search box, chips, 2 CTAs, 4 trust tiles) + 3-layer dark image collage | Clean two-column layout: copy + CTAs + service indicator on the left, framed photo + floating card on the right |
| Background | Deep navy gradient with grid overlay and ring | Light off-white → soft blue gradient with subtle brand-coloured glows |
| H1 | "Precision in every diagnosis, from booking to report." (italic gradient) | **"Quality Diagnostics. Right at Your Doorstep."** (navy + orange accent) |
| Supporting copy | Platform description incl. "pick a test center" | Brief copy: "Book your diagnostic tests online and let our trained professionals collect your samples from the comfort of your home." |
| CTAs | "Book Appointment" + "Track Appointment" (+ search as competing primary) | **"Book a Test" → `/book`** (primary) · **"Explore Tests" → `/tests`** (secondary) |
| Service indicator | Trust tile "Home collection" | **"Convenient Home Sample Collection"** card with icon + short line |
| Hero image | `sample-collection-tube.jpg` + `prep` thumbnail + tracking card (with "N test centers") | New dedicated `public/images/hero/home-sample-collection-hero.jpg` (crop of the blood-draw storyboard frame), used only in the hero; subtle "Illustrative visual" note |
| Animations | Pulsing dot + hover transitions only | Staggered entrance (eyebrow, heading, lead, CTAs, service card), image reveal, gentle float on the floating card, button hover lift — CSS only |
| Reduced motion | Not handled | `@media (prefers-reduced-motion: reduce)` disables all hero animations/transitions |

## 2. Responsive & functional test results

| Check | 1440×900 | 1280×800 | 768×1024 | 390×844 |
|---|---|---|---|---|
| Page horizontal overflow (`scrollWidth == innerWidth`) | ✅ 1440/1440 | ✅ 1280/1280 | ✅ 768/768 | ✅ 390/390 |
| H1 rendered text | "Quality Diagnostics. Right at Your Doorstep." | same | same | same |
| H1 computed size | 64.8px | 57.6px | 35.33px | 36.66px |
| Hero image loaded (`naturalWidth`) | ✅ 1145 | ✅ 1145 | ✅ 1145 | ✅ 1145 |
| Primary CTA href | `/book` | `/book` | `/book` | `/book` |
| Secondary CTA href | `/tests` | `/tests` | `/tests` | `/tests` |
| Floating card inside viewport | ✅ `left 757 → right 1077` | ✅ `674 → 994` | ✅ `74 → 394` | ✅ `11 → 379` (static below image) |
| Console errors / page errors | 0 | 0 | 0 | 0 |

- **CTA navigation:** `Book a Test` targets the existing protected `/book` route (redirects to login when logged out, booking page when signed in); `Explore Tests` targets the real `/tests` catalogue — both verified in DOM (`href` attributes).
- **Mobile:** buttons stack full-width (50px min height, comfortable touch targets), image is cropped by `object-fit: cover` with fixed `aspect-ratio` (no layout shift), float card becomes static so it never leaves the viewport, no horizontal scroll.
- **Layout stability:** animations use `transform` and `opacity` only; the hero image has explicit `width`/`height` + CSS `aspect-ratio`, so no space is reserved/unreserved after load.
- **Reduced motion:** with `prefers-reduced-motion: reduce` emulated, `.hero-v2-title` and `.hero-v2-float-card` report `animation-name: none`, transition duration `0s`, and the title remains visible (`opacity: 1`).
- **Accessibility:** semantic `<section aria-labelledby="hero-title">` with a single `<h1 id="hero-title">`; descriptive `alt` on the hero image plus visible "Illustrative visual" note; decorative shapes marked `aria-hidden`; visible `:focus-visible` outline (3px) on both CTAs; text contrast navy `#0b1c3f` on light `#f2f6fc` and white on orange `#f26b0f` primary button.
- **Claim safety:** no certifications, counts, ratings, testimonials or statistics were added; the hero copy is the brief's approved copy and the image is a crop of the previously approved storyboard (no fabricated facility photo).

## 3. Screenshots

- Before: `docs/qa/hero-before/{desktop-1440,laptop-1280,tablet-768,mobile-390}.png`
- After: `docs/qa/hero-after/{desktop-1440,laptop-1280,tablet-768,mobile-390}.png`

## 4. Notes / limitations

- No image-generation tool is available in this environment, so the hero photo is a fresh, tighter crop of the approved `docs/brand/avinya-diagnostics-storyboard.jpg` blood-draw frame (upscaled 1.6× to 1145×827), used only in the hero. If a brand-new photograph is required, it can be dropped into `public/images/hero/home-sample-collection-hero.jpg` without code changes.
- GSAP is not installed and was not added (CSS animations alone satisfy the lightweight-animation requirement).
- The staging URL is a Cloudflare quick tunnel to the local dev servers; screenshots were taken through it while those were running.
