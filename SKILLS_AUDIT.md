# SKILLS AUDIT — Avinya Diagnostics

> **Historical audit (25 December 2026).** It records skills used during the earlier Vite-era audit and is preserved for the audit trail. It does not describe the current Next.js public redesign or the currently installed skills; see `AGENTS.md` for the current agent/skill organization and `README.md` for current commands.

**Date:** 25 December 2026 (audit refresh)
**Purpose:** Inventory installed skills, record which were actually used for this audit, and state gaps against the brief honestly.
**Previous version archived:** `docs/archive/SKILLS_AUDIT-2026-12-25-pre-live-data-audit.md`

## 1. Installed project skills

- **`.opencode/skills/` — 38 skills** (mirrored in `.commandcode/skills/`): `avinya-brand-governance`, `design-systems`, `geo-optimizer`, `independent-review-loop`, `industry-website-intelligence`, `marketing-ai-seo`, `marketing-analytics`, `marketing-content-strategy`, `marketing-copywriting`, `marketing-cro`, `marketing-schema`, `marketing-seo-audit`, `mobile-native`, `playwright-best-practices`, `privacy-engineering`, `safe-skill-vendor`, `section-agent-assignment`, `seo-geo`, `seo-local`, `seo-schema`, `skill-discovery`, `task-register`, `ui-ux-pro-max`, `vercel-react-best-practices`, `web-design-guidelines`, `web-frontend-design`, `web-quality-accessibility`, `web-quality-audit`, `web-quality-best-practices`, `web-quality-core-web-vitals`, `web-quality-performance`, `web-security-review`, `website-audit`, `website-cto-orchestration`, `website-master-prompt`, `website-orchestrator`, `website-release-gate`.
- **`.opencode/agents/`:** 281 agent definitions; workflow register in `.opencode/workflow/`; docs in `docs/agent-system/`.
- **Session-level skills available in this environment:** `agent-browser`, `design`, `web-design-guidelines`, `writing-guidelines`, `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-optimize`, `vercel-react-view-transitions`, `vercel-react-native-skills`, `deploy-to-vercel`, `vercel-cli-with-tokens`, `command-code-knowledge`, `config`, `loop`, `mod-builder`, `skill-builder`.

## 2. Skills actually used in this audit

| Skill | How it was applied |
|---|---|
| `agent-browser` (session, v0.27.0) | Staging website & admin functionality audit — desktop 1440 / mobile 390 navigation, DOM checks, screenshots (`docs/qa/audit-2026-12-25/`) |
| `web-security-review` | OWASP-style review in `SECURITY_AUDIT.md` (auth, RBAC, injection, XSS, CSRF, exposure) |
| `privacy-engineering` | Customer/medical data handling review (reports, patient ownership, audit trail, backups) |
| `web-quality-audit` / `web-quality-best-practices` | Page quality + console/overflow checks in `FUNCTIONALITY_AUDIT.md` |
| `web-quality-accessibility` | Heading/alt/focus/contrast notes carried in hero & page checks |
| `avinya-brand-governance` | Verified no invented claims/contact facts in pages/settings (`lab_address`/`lab_email` blank, no fake accreditation) |
| `ui-ux-pro-max` / `web-frontend-design` | Visual/layout sanity of homepage & admin screens during browser audit |
| `website-release-gate` | Deliverable completeness + "no success claim without evidence" applied to audit reports |
| `vercel-react-best-practices` | Review lens for React pages/CartContext (no blocking issues found) |
| `independent-review-loop` / `task-register` / `section-agent-assignment` | Process framing for audit → report → approval gate |

## 3. Gaps vs the brief's expected skills

| Brief expects | Installed? | What was done instead |
|---|---|---|
| Laravel development | **No** — and the project is **not Laravel** (Core PHP 8 + PDO) | Audited against the repo's actual architecture; documented the stack mismatch in `PROJECT_AUDIT.md` |
| PHP architecture / MySQL / database management | **No dedicated skill** | Manual code + SQL read-only inspection; backup via `mysqldump` + restore-read verification |
| Git skill | **No** | Plain `git` CLI (status, log, archive moves, commit) |
| QA / automated testing skill | **No dedicated QA skill installed** | `agent-browser` browser audit + existing `backend/scripts/qa_pricing_test.php` + read-only API checks; no tests were claimed as passed without execution |
| "OpenCode Browser" | **Not installed** in this session | Used **`agent-browser` 0.27.0** (installed and working) |
| Playwright | `playwright-best-practices` skill exists, but Playwright is **not installed** in the project | Not used; `agent-browser` used for all browser checks |
| Deployment skill | `website-release-gate` present; no Hostinger-specific skill | Verified release build/scripts by reading + prior build run; no deploy executed |

No skill was claimed to be used that is not installed. No third-party skill was installed during this audit (none needed).

## 4. Skill-driven safeguards followed

- Evidence first: every claim in the audit reports is backed by a live command result, SQL output, or screenshot path.
- Read-only discipline: no destructive SQL, no `migrate:fresh`/`db:wipe`, no writes to business tables.
- Brand governance: did not add or claim contact facts; flagged blank lab address/email/hours as "needs business input".
- Honest reporting: simulated payments, missing email/SMS/WhatsApp, missing automated test framework and unexecuted Hostinger deploy are listed as limitations, not hidden.
