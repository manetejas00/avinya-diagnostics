# SKILLS AUDIT — Avinya Diagnostics

**Date:** 25 December 2026
**Purpose:** Inventory the skills/agent configuration available to this project, map them to the work, and record gaps honestly.

## 1. Project skill library (`.opencode/skills` — mirrored in `.commandcode/skills`)

38 skills installed (plus 281 agent definitions in `.opencode/agents`, workflow register in `.opencode/workflow`, docs in `docs/agent-system/`):

| Skill | Relevance to this task |
|---|---|
| `avinya-brand-governance` | **Used** — confirmed brand facts, claims that must never be invented (email, address, accreditations, stats, reviews), palette |
| `ui-ux-pro-max` | **Used** — interface/UX review guidance for hero + admin tables |
| `web-frontend-design` | **Used** — hero visual direction |
| `web-design-guidelines` | **Used** — UI review checklist |
| `web-quality-accessibility` | **Used** — WCAG 2.2 checks (hero, forms, tables) |
| `web-quality-performance` / `web-quality-core-web-vitals` | **Used** — LCP/CLS/INP checks for hero image + animations |
| `web-quality-audit` | **Used** — evidence-led page checks |
| `web-security-review` | **Used** — OWASP review of new/changed endpoints (pricing leak, authz) |
| `privacy-engineering` | **Used** — customer/medical data handling review (address, reports) |
| `independent-review-loop` | **Used** — self-review before QA sign-off |
| `section-agent-assignment` / `task-register` | **Used** — phase/task decomposition bookkeeping |
| `mobile-native` | **Used** — mobile hero/checkout ergonomics |
| `marketing-copywriting` / `marketing-cro` | Reference only (hero copy is fixed by the brief) |
| `playwright-best-practices` | Guidance only — **Playwright is not installed**; browser QA runs on `agent-browser` |
| `website-release-gate` | **Used** — release checklist before commit/push |
| `website-orchestrator` / `website-cto-orchestration` / `website-master-prompt` / `website-audit` | Project process docs (AGENTS.md) — referenced, not executed as agents in this session |
| SEO / GEO / marketing skills (`seo-*`, `geo-optimizer`, `marketing-*`) | Not central to this task; hero keywords respected |
| `skill-discovery`, `safe-skill-vendor`, `skills-*` | Not needed |

## 2. Session-level skills available in this environment

`agent-browser`, `design`, `web-design-guidelines`, `writing-guidelines`, `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-optimize`, `vercel-react-view-transitions`, `vercel-react-native-skills`, `deploy-to-vercel`, `vercel-cli-with-tokens`, `command-code-knowledge`, `config`, `loop`, `mod-builder`, `skill-builder`.

Used in this task: **`agent-browser`** (browser QA, screenshots, E2E), `design` (hero direction), `web-design-guidelines` (UI review), `vercel-react-best-practices` (React changes). `deploy-to-vercel` is **not** applicable — production target is Hostinger, not Vercel.

## 3. Skills the brief expects but that are NOT installed

| Brief expects | Status | Substitute used |
|---|---|---|
| Laravel development | **Missing** (and no Laravel in project) | Existing Core PHP 8 conventions; `web-security-review` for PHP/API checks |
| PHP architecture / best practices | **Missing** | Existing project patterns (controllers → services → PDO, `Validator`, `Auth`, `Audit`) |
| React development | Session skill `vercel-react-best-practices` present | Used |
| MySQL design / migrations | **Missing** | Existing `database/migrations/*.sql` convention + new `schema_migrations` runner |
| API development | **Missing** | Existing Router/Response conventions |
| Auth & authorization | **Missing** | Existing `Auth::requirePermission` patterns + `web-security-review` |
| UI/UX design, responsive | Present (`ui-ux-pro-max`, `design`, `mobile-native`, `web-frontend-design`) | Used |
| GSAP animations | **Missing** (GSAP not installed) | CSS keyframes + `prefers-reduced-motion`; no new dependency |
| Git / GitHub workflows | **Missing** | Plain git CLI per project convention |
| Security auditing | Present (`web-security-review`, `web-quality-best-practices`) | Used |
| Performance / image optimisation | Present (`web-quality-performance`, `web-quality-core-web-vitals`) | Used |
| SEO & accessibility | Present (`web-quality-accessibility`, `seo-*`, `marketing-schema`) | Used for hero a11y |
| QA & automated testing | **Missing** dedicated runner skill | New dependency-free `backend/scripts/qa_pricing_test.php` + `agent-browser` E2E |
| OpenCode Browser automation | **Not available**; `agent-browser` 0.27.0 is installed and used instead | Used |
| Production-readiness auditing | Present (`website-release-gate`, `web-quality-audit`) | Used |

No relevant skill was invented or claimed beyond what exists. Installation of third-party skills was not required (no vendor installer run); missing capabilities are covered by the repo's own patterns and the checks above.
