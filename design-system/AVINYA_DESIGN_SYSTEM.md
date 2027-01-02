# Avinya Shared Design System v1.0

**Applies to:** Avinya Care Foundation (`avinyacarefoundation.org`) and Avinya Diagnostics (`diagnostics.avinyacarefoundation.org`).
**Canonical tokens:** [`styles/avinya-tokens.css`](../styles/avinya-tokens.css) (copied identically into both Next.js repositories).
**Generated:** 02 Jan 2027.

> The two applications live in separate repositories and deploy separately. This document and `avinya-tokens.css` are the single specification; changes must be copied to both repositories. A future version may publish the tokens as a private npm package.

## 1. Brand colour extraction (from the official logos)

| Token | Value | Role | 60-30-10 share |
|---|---|---|---|
| `--color-paper-50` | `#fbf9f6` (NGO warm paper) / Diagnostics mapped to same warm neutral | Page backgrounds | **60% neutral light** |
| White `#ffffff` | Cards, header, surfaces | Surfaces within the 60% | |
| Navy 950/900 | `#0b1c3f` | Headings, footer/dark surfaces, primary ink | **30% brand** |
| Medical blue 700 | `#0b4ea2` | Links, focus rings, secondary actions | |
| Orange 700/500 | `#c2520a` / `#f26b0f` | Primary CTA, active nav, highlights | **10% accent** |
| Healthcare green 700 | `#26784b` | Success states, medical confirmations, WhatsApp-adjacent trust signals | semantic |
| WhatsApp | `#25d366` (brand-recognised action only) | WhatsApp buttons | semantic action |

Contrast (verified by calculation): orange-700 `#c2520a` on white = **4.66:1** (WCAG AA normal text); navy on white = 16.77:1; white on navy = 16.77:1. Orange-500 `#f26b0f` on white (3.05:1) is used only for large/bold display contexts; button backgrounds use orange-700.

No purple gradients, no glassmorphism. Healthcare-trustworthy light surfaces, 1px borders (`--color-line: #e8dfd5`), and soft shadows (`--elev-1..3`).

## 2. Typography — exactly two families

- **Plus Jakarta Sans (600/700/800)** for display/headings (`--font-display` → `--font-jakarta`).
- **Inter (400–800)** for body, UI labels, data and buttons (`--font-sans`).

Loaded with `next/font/google` in each root layout (self-hosted by Next.js; no external stylesheet request).

### Fluid scale (`clamp`, 320 → 1440+)

| Role | Token | Size |
|---|---|---|
| Hero H1 | `--text-hero` | 36 → 64px |
| Section H2 | `--text-section` | 28 → 40px |
| Subhead H3 | `--text-subhead` | 20 → 24px |
| Body | `--text-body` | 16 → 18px, line-height 1.65–1.7 |
| Labels | `--text-label` | 14px |

Hero H1 markup uses `text-[clamp(2.25rem,1.35rem+3.8vw,4rem)]`; section H2 uses `text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)]`. Headings keep `text-wrap: balance`.

## 3. Eight-point spacing grid

`--space-1..8 = 8/16/24/32/48/64/80/96px`. Tailwind's 8-based scale (`p-2=8px`, `p-4=16px`, `p-6=24px`, `p-8=32px`, `p-12=48px`, `p-16=64px`, `p-20=80px`, `p-24=96px`) is the default. Avoid 5/7/11/13/15px padding except hairline borders. Section rhythm uses `.section-space` (`clamp(3.2rem,5.5vw,4.6rem)` ≈ 51–74px).

## 4. Components

- **Buttons:** radius 10–14px, min-height 44px (mobile), 150–200ms transitions, `.pressable` gives `:active scale(.98)`. Primary = orange-700; secondary = white with navy/blue border; WhatsApp = green.
- **Cards:** `.av-card` — white, 1px `--color-line`, radius 14px, `--elev-1`; `.av-card-hover` lifts to `--elev-2` and −2px on hover (pointer-hover devices only; disabled for `prefers-reduced-motion`).
- **Badges:** uppercase 11–12px, letter-spacing .08em, tinted 50-level backgrounds (`orange-50`, `blue-50`, `green-50`).
- **Inputs:** `.field-input`, 10px radius, focus ring `0 0 0 3px rgba(11,78,162,.16)` + 3px visible `:focus-visible` outline.
- **Navigation:** 64px desktop header (h-16), 56px compact mobile header (h-14); desktop links appear at `xl` (≥1280px) on both sites; five-tab fixed bottom bar below `md` with 52px targets, active tinted pill + 4px dot, `env(safe-area-inset-bottom)` padding.

### Bottom navigation (authoritative labels)

- NGO: **Home · Projects · Camps · Donate · More**
- Diagnostics: **Home · Tests · Packages · Enquire · More**

"More" opens the full navigation drawer. Diagnostics' drawer must remain a sibling of the sticky blurred header (a fixed descendant of a `backdrop-filter` element is contained to the header box — a production defect found and fixed).

## 5. Motion

150/200/250ms tokens with `--ease-healthcare: cubic-bezier(.22,1,.36,1)`. No scroll hijacking; NGO homepage stays free of scroll-triggered reveal choreography. All animation is disabled/capped by the global `prefers-reduced-motion` block.

## 6. Mobile app-like shell

- Fixed bottom bar (above content with matching `pb-[calc(4.75rem+safe-area)]` on `<main>`).
- PWA: `manifest.webmanifest`/`site.webmanifest` (192/512 + maskable), `sw.js` network-first navigations + stale-while-revalidate static, `/api/` never intercepted, `PWARegister` with immediate registration when `document.readyState === 'complete'`.
- Verified widths: 320, 360, 390 (Android), 393/430 (iPhone), 768, 1024, 1440, 1920 — no horizontal overflow, no overlapping floating controls.

## 7. Accessibility & performance targets

- WCAG 2.2 AA: 4.5:1 body contrast, 44px touch targets, visible focus, ARIA menu/dialog semantics, Escape closes overlays, focus stays in dialog.
- Targets: LCP < 2.5s, CLS < 0.1, INP < 200ms, Lighthouse ≥ 90. Fonts are self-hosted via `next/font`; images use explicit dimensions and lazy loading below the fold.

## 8. Content honesty (unchanged)

No invented statistics, testimonials, clinicians, accreditations, prices in WhatsApp messages, or patient records on production. Dev/QA demo data stays fictional and is never imported into production. WhatsApp messages auto-populate selected test/package/service and page context, plus blank editable patient fields (name, age, gender, location, date, home collection, notes).
