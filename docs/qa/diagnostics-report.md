# Avinya Diagnostics — Production QA Report (Stage 0–3 slice)

Date: 2027-01-01 · Branch: `feature/production-qa-healthcare-enhancement` · Commit: `53f1a90`

## Scope executed

- Stage 0 inventories: 51 page components (18 public, 8 patient, 25 admin), 30 files containing forms, 60 backend PHP files (`docs/qa/route-form-admin-inventory.md`).
- FAQ audit: schema (`database/schema.sql` `faqs` table), admin UI (`AdminFaqsPage.jsx`), public page (`FaqsPage.jsx`), and idempotent content migration `database/migrations/2026_12_26_013_faq_content.sql` (14 approved FAQs, insert-if-missing by question, no truncation/overwrite). No duplicate seeder created — existing migration already satisfies the brief.
- Production build: `npm run build` passes (chunk-size warning only).
- Live read-only checks: all public SPA routes return 200 (old bundle), `/api/health` 200.

## Test results

| Area | Status | Evidence |
|---|---|---|
| Production build (`npm run build`) | Passed | Vite build completes |
| Live public routes (read-only) | Passed | /, /tests, /packages, /services, /home-collection, /book, /track, /contact, /about, /faqs, /ngo-support, /login, /register, /cart → 200 |
| Live integration APIs | Blocked | `/api/v1/integration/tests|packages|health` → 404 on current live bundle |
| FAQ migration idempotency | Passed (code audit) | Insert-if-not-exists pattern; not executed against production DB |
| FAQ live visibility | Blocked | Requires production deploy (below) |
| Admin CRUD / payments write tests | Not Executed | Require authorized staging/local DB session; local QA suites exist under `tests/qa/` but need local MySQL+PHP API |
| Production deploy | Blocked | `deploy-production.yml` requires `PROD_SSH_PRIVATE_KEY`, `PROD_SSH_HOST`, `PROD_SSH_PORT`, `PROD_SSH_USER`, `PROD_PATH`; latest run by SHA failed at Configure SSH |
| Lighthouse scores | Not Executed | — |

## Remaining blockers

1. **P1 — Production SSH secrets missing** in GitHub (`PROD_SSH_*`, `PROD_PATH`). Until configured, the redesigned homepage (`3153388`), FAQ content, and integration APIs cannot reach the live site.
2. Authorized staging environment/accounts for booking/payment/admin write-path E2E.
3. Local MySQL/PHP runtime for running `tests/qa/run-all.mjs` suites (not available in this environment).
