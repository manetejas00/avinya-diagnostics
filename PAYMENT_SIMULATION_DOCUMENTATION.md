# Payment Simulation Documentation

**Project:** Avinya Diagnostics (Test Path Lab)  
**Date:** 2026-12-27  
**Scope:** Temporary QA/testing payment simulation (no real gateway, no real money)

## 1. Purpose

The application currently has **no live payment gateway**. To validate end-to-end booking, payment recording, confirmations, invoices and admin payment management, a temporary **payment simulation** mode records selected payment methods as successful in a clearly labelled, auditable way.

Simulation is for QA/testing only. It **never** contacts a gateway, **never** collects card details, and **never** moves real money.

## 2. Configuration

Environment variables (`.env`, see `.env.example`):

| Variable | Values | Default | Meaning |
|---|---|---|---|
| `PAYMENT_MODE` | `disabled` \| `simulation` | `disabled` | `disabled` = production-safe default (no simulation). `simulation` = QA mode that records COD/Card/Pay Now as simulated paid. |
| `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION` | `true` \| `false` | `false` | Safety override. Simulation is ignored in production unless this is explicitly `true`. |

**Production safety guard (enforced in code):** `PaymentService::mode()` returns `simulation` only when `PAYMENT_MODE=simulation` AND (`APP_ENV !== 'production'` OR `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=true`). Otherwise it returns `disabled`.

Evidence (local production-guard check, 2026-12-27):
- `APP_ENV=production`, `PAYMENT_MODE=simulation`, allow flag unset/false → `/api/public/meta` reported `payment_simulation=false`, `payment_mode=disabled`.
- Local dev (`APP_ENV=development`, `PAYMENT_MODE=simulation`) → `/api/public/meta` reported `payment_simulation=true`, `payment_mode=simulation`.

## 3. Supported methods and outcomes

| UI method | Stored `payment_method` | `disabled` mode (default/production-safe) | `simulation` mode (QA) |
|---|---|---|---|
| Cash on Delivery (COD) | `cod` | Accepted; appointment/payment remain **pending** (not prepaid). | Accepted; recorded as **paid (SIMULATED, QA only)**. |
| Card Payment | `card` | Rejected (422): "Online and card payments are not available yet..." | Recorded as **paid (SIMULATED, QA only)**. No card fields shown/accepted. |
| Pay Now / Online Payment | `online` | Rejected (422): "Online and card payments are not available yet..." | Recorded as **paid (SIMULATED, QA only)**. No gateway redirect. |
| Cash (legacy admin) | `cash` | Accepted as pending/manual. | Accepted; treated as pending/manual unless explicitly recorded. |
| Pay at Lab (legacy) | `pay_at_lab` | Accepted as pending/manual. | Accepted as pending/manual. |

**Important COD note:** COD is not actually prepaid in real life. Marking COD as `paid` happens **only** in simulation mode and is labelled SIMULATED/QA-only in the payment note and reference. In `disabled` mode COD remains `pending`/unpaid until staff records payment.

## 4. What a simulated success records

On successful simulated booking/payment (`PaymentService`):
- `appointments.payment_status` = `paid`
- `appointments.payment_method` = selected method (`cod`/`card`/`online`)
- `payments.status` = `paid`
- `payments.method` = selected method
- `payments.reference` = `SIM-<APPOINTMENT_REF>-<8-hex>` (unique, clearly simulated)
- `payments.notes` = `SIMULATED <Method label> payment (PAYMENT_MODE=simulation, QA only - no real money moved).`
- `payments.paid_at` = current timestamp
- `payments.recorded_by_user_id` = booking actor user id
- `invoices.status` = `paid` (synced by appointment/payment flow)

The API response and admin/patient UI display the method label, Paid status, reference and notes. The booking confirmation and invoice modal show the simulated reference/notes.

## 5. Architecture (modular, gateway-ready)

Central service: `backend/services/PaymentService.php`
- `mode()` — resolves `disabled`/`simulation` with production safety guard.
- `isSimulation()` — boolean for simulation mode.
- `validatePaymentMethod($method)` — normalises/validates method; rejects `card`/`online` when not in simulation.
- `createPaymentRecord($appointmentId, $method, $amount, $actorUserId, $context)` — creates payment; simulated methods become paid with SIM reference/notes; non-simulated become pending.
- `updatePaymentStatus($paymentId, $status, $actorUserId, ...)` — admin/staff status update with simulation rules.
- `markAppointmentPaid($appointmentId, $method, $amount, $actorUserId, $context)` — delegates to create/record flow.
- `getPaymentDetails($appointmentId)` — returns payment record(s).
- `meta()` — exposes `payment_mode` and `payment_simulation` for frontend.

Integration points:
- `backend/services/AppointmentService.php` — uses `PaymentService` for booking-time payment creation; stores `payment_method` via `PaymentService::defaultMethod()` / validated value.
- `backend/controllers/PublicController.php` — exposes `payment_mode`/`payment_simulation` in `/public/meta`.
- `backend/config/config.php` + `.env.example` — `payment_mode` / `payment_simulation_allow_in_production`.
- `backend/helpers/Constants.php` — method/status labels and simulated-method set.
- Frontend: `src/pages/public/BookAppointmentPage.jsx` (method selector + simulation notice), `src/pages/admin/AdminAppointmentDetailPage.jsx` / `AdminPaymentsPage.jsx` / `AdminAppointmentNewPage.jsx` (simulation-aware labels/options), `src/components/common/InvoiceModal.jsx` (payment records).

## 6. Database

Migration: `database/migrations/2026_12_27_014_payment_simulation.sql` (applied locally; tracked in `schema_migrations`).

Changes:
- `appointments.payment_method` ENUM includes `cod`,`card`,`online` (plus legacy `cash`,`pay_at_lab`); default `cod`.
- `payments.method` ENUM includes `cod`,`card`,`online` (plus legacy `cash`,`pay_at_lab`).
- `payments` has `UNIQUE KEY uq_payments_appointment (appointment_id)` to prevent duplicate payment rows per appointment (idempotency/backstop).
- Existing `cash`/`pay_at_lab` rows mapped to `cod` in the migration's data update.

Idempotency/race handling:
- Booking/payment creation runs inside DB transaction (appointment service).
- Unique appointment/payment constraints prevent duplicate appointment/payment records on retry.
- Admin payment update re-checks current status/method rules.

## 7. Admin visibility

Admin can view/manage payments in:
- **Admin > Appointments > Appointment detail**: shows Total amount, Payment method, Payment status, Invoice number/status, Payment reference, Paid at; "Record / update payment" modal shows simulation notice when active and allows method/status update per rules.
- **Admin > Payments**: payments list/filter (search, status, method) shows method label, Paid status, SIM reference and SIMULATED note; Invoices tab lists invoice status.

## 8. How to disable simulation

For production / real gateway preparation:
1. Set `PAYMENT_MODE=disabled` (or remove it; default is disabled).
2. Keep `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false`.
3. Ensure `APP_ENV=production`.
4. Redeploy/restart PHP-FPM or the PHP process so env is re-read (env is loaded at bootstrap).
5. Verify `/api/public/meta` returns `payment_simulation=false`, `payment_mode=disabled`.
6. Verify booking API rejects `card`/`online` with 422 and records `cod` as pending.

To fully remove simulation code later (when integrating a real gateway): replace `PaymentService` simulation branch with gateway order/capture/webhook verification, keep the same `PaymentService` interface and DB status model, and retain idempotency (unique keys + transaction + webhook/reference dedupe).

## 9. Security / safety notes

- No real card numbers, CVV, expiry, or gateway secrets are collected or stored.
- Simulated references are clearly prefixed `SIM-` and notes contain `SIMULATED ... QA only`.
- Payment status updates are authenticated + permission-checked (`payments.manage` / `payments.view`).
- Simulation cannot silently activate in production because of the `APP_ENV` + allow-flag guard.
- Do not set `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=true` on a real production server.
