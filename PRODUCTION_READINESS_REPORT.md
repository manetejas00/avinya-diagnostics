# Production Readiness Report

**Project:** Avinya Diagnostics (Test Path Lab)  
**Date:** 2026-12-27  
**Decision:** **NOT READY for real-money production payments. Conditionally ready for controlled QA/staging with simulation explicitly configured.**

## 1. Executive status

The application passed the executed local QA scope for the core patient/admin flows and the temporary payment-simulation workflow. The remaining blockers are process/integration risks (no real payment gateway, dependency advisory requiring a breaking upgrade, and production config discipline).

## 2. QA metrics (actual)

| Suite | Total | Passed | Failed | Blocked | Executed | Pass rate |
|---|---:|---:|---:|---:|---:|---:|
| API / integration / security / performance | 135 | 134 | 1 | 0 | 135 | 99.3% |
| Browser E2E (Playwright Chromium) | 26 | 26 | 0 | 0 | 26 | 100.0% |
| Combined | 161 | 160 | 1 | 0 | 161 | 99.4% |

Pass rate = Passed / Executed × 100 (blocked excluded from denominator).

## 3. What passed

- Patient registration/login/logout, protected-route enforcement.
- Public catalogue/packages/home/contact/FAQs/track pages.
- Booking flow (cart → slot/date → address → payment → confirmation) for COD, Card, Pay Now/Online in **simulation mode**.
- Simulated payments recorded as PAID with `SIM-` reference and SIMULATED QA-only note; no card data requested; no gateway redirect.
- Admin dashboard/appointments/payments/reports/samples/patients/users/settings/CRM routes rendered for lab admin.
- Admin payment visibility: appointment detail + payments list + invoice modal showed simulated method/status/reference.
- IDOR/authz checks (patient cannot access admin/other patient data).
- Basic SQLi/XSS/upload/error-handling/CORS/header/rate-limit checks.
- Frontend production build (`npm run build`).
- Production simulation guard: `APP_ENV=production` + `PAYMENT_MODE=simulation` without allow flag => simulation disabled in meta.

## 4. Open defects / risks

| ID | Severity | Status | Risk | Required action |
|---|---|---|---|---|
| BUG-007 | High | Open | `react-router`/`react-router-dom` npm advisories (and dev-chain vite/esbuild advisories) remain; fix requires breaking upgrades. | Schedule dependency upgrade on a branch, run full regression (routing + build + E2E), then deploy. |
| BLK-001 | Critical for real payments | Blocked/by design | No real payment gateway integrated. Simulation is not real payment confirmation. | Integrate a real gateway (order creation, server-side verification, webhook signature/idempotency, refund/cancel states) before accepting real money. |
| N/A | High | Control | Simulation could be dangerous if enabled in production. | Keep `PAYMENT_MODE=disabled` and `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false` in production; verify `/api/public/meta`. |
| N/A | Medium | Control | Local QA created test users/appointments/payments. | Clean QA data before sharing/staging demos (or use isolated DB). |
| N/A | Medium | Observation | Vite build warns about >500kB chunks. | Performance optimisation (code splitting) — not a functional blocker. |

## 5. Payment go-live checklist (before real payments)

- [ ] Set `PAYMENT_MODE=disabled` (or remove) in production.
- [ ] Keep `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false`.
- [ ] Confirm `/api/public/meta` shows `payment_simulation=false`.
- [ ] Integrate real gateway with server-side payment verification (never trust client-only success).
- [ ] Implement gateway webhooks with signature verification and idempotent processing.
- [ ] Store gateway payment IDs/statuses; reconcile pending/failed/refunded states.
- [ ] Add refund/chargeback/failure handling and admin reconciliation.
- [ ] PCI/secret handling review (no card data on app servers unless using compliant hosted fields).
- [ ] Run full regression + security review on the real gateway flow.
- [ ] Back up DB before migration/deploy.

## 6. Deployment recommendation

- **Do not deploy the simulation-enabled configuration to production.**
- **Do not claim real payment processing.**
- Safe next step: deploy/stage with `PAYMENT_MODE=disabled` after review, then implement real gateway in a separate change with its own QA.

## 7. Evidence

- `QA_TEST_CASES.md`
- `QA_EXECUTION_REPORT.md`
- `BUG_REPORT.md`
- `PAYMENT_SIMULATION_DOCUMENTATION.md`
- `QA_AUDIT_REPORT.md`
- `tests/qa/` scripts and local `tests/qa/results` / `tests/qa/artifacts` outputs (gitignored)
