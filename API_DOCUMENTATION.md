# API Documentation — Avinya Diagnostics Laboratory System

**Base URL (development):** `/api` (Vite proxies to `http://127.0.0.1:8000/api`)  
**Base URL (production):** `https://<your-domain>/api` (same origin as the React app)  
**Content type:** `application/json` for requests and responses, except report upload (`multipart/form-data`), CSV export (`text/csv`) and report download (`application/pdf`).

---

## 1. Conventions

### Response envelope

Success:

```json
{ "success": true, "message": "OK", "data": { } }
```

Paginated lists:

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "items": [],
    "pagination": { "page": 1, "per_page": 15, "total": 30, "total_pages": 2 }
  }
}
```

Error:

```json
{ "success": false, "message": "Validation failed.", "errors": { "field": "Message" } }
```

Status codes: `200` OK, `201` Created, `204` CORS preflight, `400` bad request, `401` unauthenticated, `403` forbidden/inactive, `404` not found, `405` wrong method, `409` conflict (duplicate/capacity/state), `422` validation/business rule, `429` rate limited, `500` server error.

### Authentication

- `POST /auth/login` (or `/auth/register`) returns a 64-hex opaque bearer token.
- Send `Authorization: Bearer <token>` on protected requests.
- Only the SHA-256 hash of the token is stored (`auth_tokens.token_hash`). Tokens expire after `TOKEN_TTL_DAYS` (default 7 days), are revoked on logout and on password change/reset/deactivation.
- Header-token authentication means no cookie-based CSRF vector; no session cookies are used.
- `401` triggers the frontend to clear the local token and redirect to login.

### Roles & permissions (seeded)

| Role | Permissions |
|---|---|
| `super_admin` | All permissions (everything, every center, audit logs) |
| `lab_admin` (Admin) | dashboard.view, appointments.view/create/manage/assign/status/export, tests.view/manage, samples.view/assign/update, reports.view/manage/verify/publish, payments.view/manage, users.view/manage, patients.view/manage, settings.view/manage, contact.view/manage, audit.view, crm.view/manage, centers.view/manage |
| `crm` (CRM) | dashboard.view, appointments.view/create/manage/assign/status/export, tests.view, patients.view/manage, payments.view/manage, reports.view, contact.view/manage, crm.view/manage, centers.view (no audit.view) |
| `test_center` (Test Center) | appointments.view/create/manage/assign/status/export, tests.view, patients.view — **all appointment access forced to the account's own `test_center_id`**; no dashboard, CRM, payments, settings, users or audit logs; center fixed on create/update |
| `lab_technician` | dashboard.view, appointments.view/status, tests.view, samples.view/update, reports.view/manage/verify |
| `collection_staff` | dashboard.view, appointments.view (own only), samples.view/update (own only; collected/not_collected/rescheduled only) |
| `patient` (User) | Ownership-scoped patient routes only (no admin permissions); books test appointments choosing an active test center |

Permission codes: `dashboard.view`, `appointments.view`, `appointments.create`, `appointments.manage`, `appointments.assign`, `appointments.status`, `appointments.export`, `tests.view`, `tests.manage`, `samples.view`, `samples.assign`, `samples.update`, `reports.view`, `reports.manage`, `reports.verify`, `reports.publish`, `payments.view`, `payments.manage`, `users.view`, `users.manage`, `patients.view`, `patients.manage`, `settings.view`, `settings.manage`, `contact.view`, `contact.manage`, `audit.view`, `crm.view`, `crm.manage`, `centers.view`, `centers.manage`.

**Role scoping notes:** `audit.view` is granted **only** to `super_admin` and `lab_admin` (Admin). `test_center` accounts only receive appointments belonging to their assigned `test_center_id` in list/export/detail/status/assign/update/cancel; another center's appointment returns `404`. Admin, CRM and Super Admin see appointments across all centers and can filter by `test_center_id`.

### Rate limits (per IP / user, stored in `rate_limits`)

| Action | Limit |
|---|---|
| Login | 5 attempts / 15 min per IP+email, 15 min block |
| Register | 10 / 10 min per IP |
| Public tracking | 30 / 5 min per IP |
| Contact form | 5 / 10 min per IP |
| Patient booking | 15 / 10 min per user |

Blocked requests return `429` with `Retry-After` header.

---

## 2. Public endpoints

### `GET /health`
Checks API + DB connectivity. `200` with `{ status: "ok", time, php_version }`.

### `GET /public/home`
Homepage payload: `settings` (public whitelist), `categories`, `popular_tests` (up to 6), `packages` (up to 6 incl. items), `popular_packages`, `faqs` (up to 6).

### `GET /public/categories`
Active test categories with `test_count`.

### `GET /public/tests`
Query: `search`, `category` (id or slug), `popular=1`, `home_collection=1`, `sort=popular|name|price_asc|price_desc`, `page`, `per_page` (max 100, default 12). Returns active tests with category, sample type, preparation, turnaround hours, price, flags.

### `GET /public/tests/{id}`
Single active test with `packages` that include it. `404` if not found/inactive.

### `GET /public/packages`
Active packages with included `items` and `test_count`.

### `GET /public/packages/{idOrSlug}`
Active package detail by numeric ID or slug, with included item details.

### `GET /public/faqs`
Active FAQs ordered by `sort_order`.

### `GET /public/test-centers`
Active test centers (`id`, `name`, `code`, `city`, `address`, `phone`, `email`) ordered by name.

### `GET /public/time-slots?date=YYYY-MM-DD&test_center_id={optional}`
Returns `date`, `test_center_id`, `is_past_date`, `daily_capacity`, `daily_booked`, `daily_remaining`, and active `slots` each with `max_appointments`, `booked`, `remaining`, `available` (false for past dates, full slots or when daily capacity reached). When `test_center_id` is supplied, slot and daily counts are scoped to that active center (unknown/inactive center → `422`); without it, counts are combined across centers.

### `GET /public/meta`
Status/label dictionaries for the UI: appointment statuses, tracking flow, sample statuses, lab sample statuses, report statuses, payment methods/statuses, collection methods, role labels, active `test_centers`, public settings.

### `POST /public/contact`
Body: `name`, `email`, optional `phone`, `subject`, `message` (10–3000 chars). Rate-limited. Stores in `contact_messages`; `201` on success.

### `GET /public/track/{ref}?mobile={registeredMobile}`
Public appointment tracking. Requires appointment reference and matching patient mobile (last 10 digits or full digits match). Rate-limited. Returns a privacy-limited payload: reference, patient name, tests, booking/appointment date, slot, `test_center` (`id`, `name`, `city`, `address`, `phone`), collection method, status + label, last status timestamp, expected report availability (null if cancelled), cancellation reason (if cancelled), sample status, `report_available` boolean, 10-step `progress`, public `history` (status, label, timestamp — no internal notes). `404` on mismatch/not found.

---

## 3. Authentication endpoints

### `POST /auth/register`
Body: `name`, `email`, `mobile`, `password`, `password_confirmation`, optional `gender` (`male|female|other`), `date_of_birth` (YYYY-MM-DD). Creates a `patient` user + linked `patients` record, issues token. `201` returns `{ user, token, token_expires_at }`. Duplicate email → `422`.

### `POST /auth/login`
Body: `email`, `password`. Rate-limited per IP+email. On success updates `last_login_at`, issues token, returns user (with `permissions`, `patient_id` for patients), token, expiry. Invalid/unknown → `401`; inactive → `403`.

### `POST /auth/logout` 🔒
Revokes the current bearer token.

### `GET /auth/me` 🔒
Returns the current authenticated user with role, permissions, `patient_id`.

### `POST /auth/change-password` 🔒
Body: `current_password`, `password`, `password_confirmation`. Verifies current password, revokes all tokens, returns a fresh token and user payload.

---

## 4. Patient endpoints (`role: patient`; ownership enforced)

All return `401` unauthenticated, `403` for non-patient roles, `404` when the record does not belong to the logged-in patient.

| Method | Path | Description |
|---|---|---|
| GET | `/patient/profile` | Patient profile |
| PUT | `/patient/profile` | Update name, mobile, email, gender, DOB, address, city, state, pincode. Email change also updates login email with uniqueness check. |
| GET | `/patient/family-members` | List family members |
| POST | `/patient/family-members` | Add (`full_name`, `relation`, optional gender/DOB/mobile) |
| PUT | `/patient/family-members/{id}` | Update family member |
| DELETE | `/patient/family-members/{id}` | Soft-delete family member |
| GET | `/patient/appointments` | Own booking history; query `status`, `page`, `per_page` |
| POST | `/patient/appointments` | Book appointment (see booking rules) |
| GET | `/patient/appointments/{id}` | Full own appointment detail (tests, tracker, sample tracking, report, invoice, payments, history) |
| POST | `/patient/appointments/{id}/cancel` | Cancel own appointment (only before sample collection starts; not when report ready/delivered). Optional `reason`. |
| GET | `/patient/appointments/{id}/track` | Same full detail payload for tracking |
| GET | `/patient/reports` | Own published/delivered reports with latest file metadata |
| GET | `/patient/reports/{id}/download?file_id=` | Stream PDF (only own report with status `published`/`delivered`; defaults to latest version) |
| GET | `/patient/invoices` | Own invoices, paginated (`page`, `per_page`) |
| GET | `/patient/invoices/{id}` | Own invoice detail with items and payments |
| GET | `/patient/payments` | Own payment records |
| GET | `/patient/notifications` | Latest 50 notifications + `unread_count` |
| POST | `/patient/notifications/{id}/read` | Mark one read |
| POST | `/patient/notifications/read-all` | Mark all read |

### Booking payload (`POST /patient/appointments` and admin equivalent)

```json
{
  "appointment_date": "2026-12-26",
  "time_slot_id": 1,
  "test_center_id": 2,
  "collection_method": "home_collection",
  "collection_address": "House/flat, street, city, state, pincode",
  "special_instructions": "Optional",
  "payment_method": "cod",
  "test_ids": [1, 2],
  "package_ids": [1]
}
```

Rules enforced server-side inside a transaction:

1. Date must be today or future; slot must be active.
2. Test center: `test_center_id` is required, must exist and be `active`. Admin/CRM choose any active center; Test Center accounts always get their own center forced by the server.
3. Slot capacity: active (non-cancelled) appointments for date+slot+**center** < `time_slots.max_appointments`.
4. Daily capacity: active appointments for date+**center** < `laboratory_settings.daily_capacity`.
5. Duplicate prevention: same patient + date + slot + non-cancelled booking → `409`.
6. At least one test/package; all selected items must exist, be active and not soft-deleted; max 30 tests + 10 packages.
7. Home collection requires address, global `home_collection_enabled=1`, and every selected test/package to allow home collection.
8. Total = sum of item prices + (`home_collection_charge` when home collection). Online payment is **simulated**: booking is created with payment status `paid` and a `SIM-<ref>` reference. Cash / Pay at Lab start as `pending`.
9. Generates `TPL-YYYY-000001` from `appointment_sequences` (row-locked), creates snapshot rows in `appointment_tests`, status history, `sample_collections` + tracking (`pending`), invoice, payment, pending report record, and a patient notification naming the chosen center.

Admin manual booking additionally accepts `patient_id` **or** `patient: { full_name, mobile, email?, gender?, date_of_birth? }` (new patient created atomically with the booking).

---

## 5. Admin / laboratory staff endpoints

All endpoints below require a staff role + the specific permission noted; for `collection_staff`, appointment/sample access is restricted to records assigned to that staff member. For `test_center`, all appointment endpoints are automatically restricted to the staff member's `test_center_id` (requests for another center's appointment return `404`; list and export only include that center; create forces the own center). Admin/Super Admin/CRM can filter by `test_center_id` and see all centers.

### Dashboard

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/dashboard` | dashboard.view | Cards, charts and recent appointments from MySQL. Collection staff receive a role-scoped dashboard (assigned/pending/collected counts, collection status distribution, upcoming collections). General staff receive 11 cards + secondary stats + 6 chart series. |

### Appointments

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/appointments` | appointments.view | Paginated list. Query: `search` (ref/patient/mobile/email), `status`, `date`, `payment_status`, `collection_method`, `agent_id`, `test_id`, `test_search`, `test_center_id` (ignored/overridden for Test Center accounts), `page`, `per_page` |
| POST | `/admin/appointments` | appointments.create | Create manual booking (existing or new patient). Requires `test_center_id` (active center); Test Center accounts have their own center forced; `lead_id` not allowed for Test Center accounts |
| GET | `/admin/appointments/export` | appointments.export | CSV download of filtered appointments (UTF-8 BOM, includes Test Center column; center-scoped for Test Center accounts) |
| GET | `/admin/appointments/{id}` | appointments.view | Full detail (test center, items, progress, history, sample/tracking, lab sample, report + files, invoice, payments); other-center appointments are `404` for Test Center accounts |
| PUT | `/admin/appointments/{id}` | appointments.manage | Edit/reschedule date, slot, `test_center_id` (Admin/CRM only), collection method/address, instructions. Revalidates per-center capacity/duplicates excluding self; Test Center accounts cannot move appointments to another center |
| POST | `/admin/appointments/{id}/status` | appointments.status | Body: `status`, optional `note`. Validates gates and syncs operational records (see status rules). |
| POST | `/admin/appointments/{id}/assign-agent` | appointments.assign | Body: `staff_id`, optional `note`. Updates appointment + sample staff, advances to `collection_agent_assigned` if earlier. |
| POST | `/admin/appointments/{id}/cancel` | appointments.manage or appointments.status | Body: optional `reason`. Not allowed for report-ready/delivered; sets cancelled timestamp/reason; notifies patient. |
| GET | `/admin/appointments/{id}/receipt` | appointments.view | Receipt data (detail payload) for print |
| GET | `/admin/collection-staff` | appointments.view/assign or samples.view/assign | Active collection staff with upcoming count |

#### Appointment status flow

Ordered flow (`appointment_status_history` records every transition):

`booking_confirmed` → `appointment_scheduled` → `collection_agent_assigned` → `sample_collection_pending` → `sample_collected` → `sample_received` → `testing_in_progress` → `quality_check` → `report_ready` → `report_delivered`; plus `cancelled`.

Server-side gates and sync:

- `collection_agent_assigned` requires a collection agent on the appointment.
- `report_ready` requires a report file and report status `verified`/`published`/`delivered`; if `verified`, it is published automatically at that moment.
- `report_delivered` requires a report file and status `published`/`delivered`; a `published` report is marked delivered automatically.
- Cancelled appointments cannot be edited/assigned/updated; appointments with report ready/delivered cannot be cancelled.
- Status updates sync: sample status assigned/pending/collected/received_at_lab (forward-only), lab sample status received/processing/quality_check/completed, report publication/delivery where relevant; each transition appends status history + patient notification + audit log.

### Patients

| Method | Path | Permission |
|---|---|---|
| GET | `/admin/patients` | patients.view (query `search`, `page`, `per_page`; includes appointment_count) |
| POST | `/admin/patients` | patients.manage |
| GET | `/admin/patients/{id}` | patients.view (with appointments + family members) |
| PUT | `/admin/patients/{id}` | patients.manage |

### Test catalogue

| Method | Path | Permission |
|---|---|---|
| GET | `/admin/categories` | tests.view |
| POST | `/admin/categories` | tests.manage |
| PUT / DELETE | `/admin/categories/{id}` | tests.manage (delete blocked if tests exist) |
| GET | `/admin/tests` | tests.view (query `search`, `category_id`, `status`, `page`, `per_page`) |
| POST | `/admin/tests` | tests.manage |
| GET / PUT / DELETE | `/admin/tests/{id}` | tests.view / tests.manage / tests.manage (delete blocked if in active package) |
| GET | `/admin/packages` | tests.view |
| POST | `/admin/packages` | tests.manage (`test_ids` array) |
| GET / PUT / DELETE | `/admin/packages/{id}` | tests.view / tests.manage / tests.manage |
| GET | `/admin/time-slots` | settings.view |
| POST | `/admin/time-slots` | settings.manage (`label`, `start_time`, `end_time`, `max_appointments`, `status`, `sort_order`) |
| PUT / DELETE | `/admin/time-slots/{id}` | settings.manage (delete blocked if appointments reference slot) |

Test fields: `category_id`, `code` (unique, alphanumeric/dash/underscore), `name`, `description`, `sample_type`, `preparation_instructions`, `report_turnaround_hours` (1–720), `price` (0–1,000,000), `home_collection_available`, `is_popular`, `status`. Package fields: `name`, `slug`, `description`, `price`, `report_turnaround_hours`, `home_collection_available`, `is_popular`, `status`, `test_ids`.

### Sample collections

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/samples` | samples.view | Paginated list. Query: `search`, `status`, `date`, `date_from`, `date_to`, `staff_id`, `collection_method`, `page`, `per_page`. Collection staff see only their own. |
| GET | `/admin/samples/{id}` | samples.view | Detail with tracking history, appointment status, lab sample status, tests. Collectors: own only. |
| POST | `/admin/samples/{id}/assign` | samples.assign | Body: `staff_id`, optional `note`; delegates to assignment flow |
| POST | `/admin/samples/{id}/status` | samples.update | Body: `status`, optional `note`. Collection statuses: `assigned`, `pending`, `collected`, `not_collected`, `rescheduled`, `received_at_lab`. Collection staff: own samples only and only `collected`, `not_collected`, `rescheduled`. Mapped statuses advance appointment forward (`collected`→sample_collected, `received_at_lab`→sample_received, etc.) and record sample tracking. |

### Reports

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/reports` | reports.view | Paginated list; query `search`, `status`, `date_from`, `date_to`, `page`, `per_page` |
| GET | `/admin/reports/{id}` | reports.view | Detail + file version history + items |
| POST | `/admin/reports/{id}/upload` | reports.manage | `multipart/form-data` field `file` — PDF only, max 5 MB, validated by extension, size and `finfo` MIME. New version inserted; status becomes `uploaded`; verification/publication reset; if appointment was report_ready/delivered it returns to `quality_check` (delivered reports are locked). |
| POST | `/admin/reports/{id}/verify` | reports.verify | Only `uploaded` → `verified` (requires file, non-cancelled appointment) |
| POST | `/admin/reports/{id}/publish` | reports.publish | Only `verified` → `published`; advances appointment to `report_ready` + notifies patient |
| POST | `/admin/reports/{id}/deliver` | reports.publish | Only `published` → `delivered`; advances appointment to `report_delivered` + notifies patient |
| GET | `/admin/reports/{id}/download` | reports.view | Download latest PDF file |
| GET | `/admin/reports/{id}/files/{fileId}/download` | reports.view | Download specific file version |

All report actions are audited (`report.uploaded`, `report.verified`, `report.published`, `report.delivered`, `report.downloaded`).

### Payments & invoices

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/payments` | payments.view | Paginated; query `search`, `status`, `method`, `date_from`, `date_to`, `page`, `per_page` |
| PUT | `/admin/payments/{id}` | payments.manage | Body: `amount`, `method` (`cod|card|online|cash|pay_at_lab`), `status` (`pending|paid|refunded`), optional `reference`, `notes`. Refunded payments cannot be re-paid. `card`/`online` updates are accepted only when `PAYMENT_MODE=simulation` (QA); `cod` is always a valid method. Syncs appointment payment method/status + invoice status; sets `paid_at`; notifies patient on status change; audited. |
| GET | `/admin/invoices` | payments.view | Paginated; query `search`, `status`, `page`, `per_page` |
| GET | `/admin/invoices/{id}` | payments.view | Invoice sheet with items + payments |

### Users & roles

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/users` | users.view | Paginated staff users (excludes patient role); query `search`, `role_id`, `role`, `status`, `page`, `per_page` |
| POST | `/admin/users` | users.manage | Create staff user: `name`, `email`, `phone`, `password`, `password_confirmation`, `role_id`, `status`. Creating a `collection_staff` also creates a collection staff profile. Only Super Admin can create/modify super_admin/lab_admin accounts. |
| PUT | `/admin/users/{id}` | users.manage | Update name/email/phone/role/status. Cannot change own role/deactivate self; last active Super Admin protected; role change to/from collection_staff syncs profile; deactivation revokes tokens. |
| DELETE | `/admin/users/{id}` | users.manage | Soft delete + revoke tokens (cannot delete self; last Super Admin protected) |
| POST | `/admin/users/{id}/reset-password` | users.manage | Body: `password`, `password_confirmation`; revokes user tokens |
| GET | `/admin/roles` | users.view | Roles with permissions (code + label) |

### Settings, FAQs, contact, audit

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/settings` | settings.view | Editable settings with types |
| PUT | `/admin/settings` | settings.manage | Body fields: `lab_name`, `slogan`, `contact_phone`, `instagram_url`, `facebook_url`, `lab_address`, `lab_email`, `daily_capacity` (1–1000), `home_collection_enabled`, `home_collection_charge` (≥0), `cancellation_policy`, `report_note`. Validated (URLs, email, capacity, charge). |
| GET | `/admin/contact-messages` | contact.view | Paginated; query `search`, `status` (`new|read|resolved`) |
| PUT | `/admin/contact-messages/{id}` | contact.manage | Body: `status` |
| GET | `/admin/faqs` | settings.view | All FAQs |
| POST | `/admin/faqs` | settings.manage | Create (`question`, `answer`, `category`, `sort_order`, `status`) |
| PUT / DELETE | `/admin/faqs/{id}` | settings.manage | Update / delete |
| GET | `/admin/audit-logs` | audit.view | Paginated audit entries; query `action` (substring), `entity_type`, `page`, `per_page`. **Granted only to Admin (`lab_admin`) and Super Admin** — CRM, Test Center, Lab Technician and Collection Staff receive `403`. |

### Test centers

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/test-centers` | centers.view | All non-deleted centers with `appointment_count` and `user_count` (Admin, Super Admin, CRM) |
| POST | `/admin/test-centers` | centers.manage | Create center: `name`, `code` (unique, uppercased), `city`, `address`, `phone`, `email`, `status` (`active|inactive`) |
| PUT | `/admin/test-centers/{id}` | centers.manage | Update center; only active centers can be chosen for new bookings |
| DELETE | `/admin/test-centers/{id}` | centers.manage | Soft-delete; `409` if the center has appointments or assigned staff accounts (mark inactive instead) |

Public: `GET /public/test-centers` returns active centers; `GET /public/meta` includes `test_centers`. `GET /public/time-slots?date=YYYY-MM-DD&test_center_id=ID` returns slot/daily availability scoped to that center when `test_center_id` is provided (otherwise combined). `GET /public/track/{ref}` and appointment payloads include `test_center { id, name, city, address, phone }`. Staff users (`POST/PUT /admin/users`) accept `test_center_id`, required when the role is `test_center`.

Dashboard chart payload keys: `daily_bookings` (last 14 days), `weekly_bookings` (last 8 ISO weeks), `monthly_bookings` (last 12 months), `status_distribution`, `popular_tests` (top 8), `revenue_monthly` (last 12 months paid totals). All values are aggregated from MySQL via PHP (never hardcoded).

### CRM (leads, follow-ups and conversion)

Requires staff authentication. `crm.view` grants read access; `crm.manage` grants create/update/delete/convert and activity writes. Seeded to `super_admin` (all), `lab_admin` (Admin) and `crm` (CRM). Public contact-form submissions automatically create a new `website` lead linked to the contact message. Test Center accounts have no CRM permissions (`403`).

| Method | Path | Permission | Description |
|---|---|---|---|
| GET | `/admin/crm/meta` | crm.view | Dictionaries: `lead_statuses`, `lead_sources`, `lead_priorities`, `activity_types`, `creatable_activity_types`, and assignable `staff` (active super_admin / lab_admin / crm) |
| GET | `/admin/crm/summary` | crm.view | CRM dashboard: 8 `cards` (`total_leads`, `new_leads`, `active_pipeline`, `converted_leads`, `conversion_rate`, `follow_ups_due`, `overdue_follow_ups`, `pipeline_value`), `secondary` (`open_tasks`, `leads_this_month`, `lost_leads`, `won_value`), `charts` (`leads_by_status`, `leads_by_source`, `monthly_leads`), `upcoming_follow_ups` (8) and `recent_leads` (6) |
| GET | `/admin/crm/leads` | crm.view | Paginated leads. Query: `search` (name/mobile/email/lead_ref/notes), `status`, `source`, `priority`, `assigned_to` (user id), `due` (`overdue|today|upcoming`), `page`, `per_page` |
| POST | `/admin/crm/leads` | crm.manage | Create lead: `full_name`, `mobile` or `email` (at least one), `email`, `city`, `source`, `status` (converted not allowed here), `priority`, `assigned_to_user_id`, `test_id`, `package_id`, `interest_notes`, `estimated_value`, `lost_reason`, optional initial `note`. Generates `LEAD-YYYY-000001` via `crm_lead_sequences`. |
| GET | `/admin/crm/leads/{id}` | crm.view | Lead detail: labels, overdue/follow-up state, `activities` (with per-item state), `activity_counts` (`open`, `overdue`, `due_today`, `completed`), linked `patient`, `appointment`, `contact_message` |
| PUT | `/admin/crm/leads/{id}` | crm.manage | Update lead fields. Status changes append a `status_change` activity; assignment changes append a note activity; optional `note` is attached. Setting status to `converted` directly is rejected — use the convert endpoint. Setting `lost` clears/uses `lost_reason`. |
| DELETE | `/admin/crm/leads/{id}` | crm.manage | Soft-delete lead (`deleted_at`). Linked patient/appointment records are kept. |
| POST | `/admin/crm/leads/{id}/convert` | crm.manage | Convert lead to patient: links an existing patient with the same mobile number or creates a new patient; sets `status=converted`, `converted_at`, `patient_id`; appends a `status_change` activity. Idempotent for already-converted leads. Mobile number is required for conversion. |
| POST | `/admin/crm/leads/{id}/activities` | crm.manage | Create activity: `type` (`call|email|sms|meeting|follow_up|note`), `subject`*, `notes`, `due_at`, `outcome`, `assigned_to_user_id`, `completed` (bool). Open activities must have a `due_at`. Completed call/email/sms/meeting activities update `last_contacted_at`; `next_follow_up_at` is recalculated from open due activities. Returns the refreshed lead detail. |
| GET | `/admin/crm/activities` | crm.view | Paginated activities. Query: `view` (`open|overdue|today|upcoming|completed|all`, default `open`), `type`, `assigned_to`, `lead_id`, `search`, `page`, `per_page` |
| POST | `/admin/crm/activities/{id}/complete` | crm.manage | Mark an open activity complete with optional `outcome` and `notes`; recalculates lead next follow-up. |
| DELETE | `/admin/crm/activities/{id}` | crm.manage | Delete an activity; recalculates lead next follow-up. |

**Lead statuses:** `new`, `contacted`, `follow_up`, `qualified`, `appointment_booked`, `converted`, `lost`. **Sources:** `website`, `phone`, `walk_in`, `referral`, `instagram`, `facebook`, `google`, `campaign`, `other`. **Priorities:** `low`, `medium`, `high`. **Activity types:** `call`, `email`, `sms`, `meeting`, `follow_up`, `note`, `status_change` (`status_change` is system-generated only).

**Booking link:** `POST /admin/appointments` accepts optional `lead_id`. When supplied, the new appointment is linked to the lead (`appointment_id` set, patient must match the lead's linked patient if any), the lead status becomes `appointment_booked` unless already `converted`, and a timeline activity is added. The admin UI flow is Lead detail → Convert to patient → Book appointment (`/admin/appointments/new?patient_id=…&lead_id=…`), which preselects the patient and passes the lead link.

---

## 6. Status reference

- **Appointment:** `booking_confirmed`, `appointment_scheduled`, `collection_agent_assigned`, `sample_collection_pending`, `sample_collected`, `sample_received`, `testing_in_progress`, `quality_check`, `report_ready`, `report_delivered`, `cancelled`
- **Sample collection:** `assigned`, `pending`, `collected`, `not_collected`, `rescheduled`, `received_at_lab`
- **Laboratory sample:** `pending`, `received`, `processing`, `quality_check`, `completed`
- **Report:** `pending`, `uploaded`, `verified`, `published`, `delivered`
- **Payment:** methods `cod`, `card`, `online`, `cash` (legacy), `pay_at_lab` (legacy); statuses `pending`, `paid`, `refunded`. In the current QA simulation mode (`PAYMENT_MODE=simulation`, non-production by default) COD/Card/Pay Now bookings are recorded as `paid` with a `SIM-...` reference and a `SIMULATED ... QA only` note (no real money/gateway). In `disabled` mode (default/production-safe), `card`/`online` are rejected and COD/cash/pay-at-lab remain `pending` until recorded by staff. No live payment gateway is integrated.
- **Collection method:** `home_collection`

---

## 7. Security summary

- Passwords hashed with bcrypt (`password_hash`), never stored or logged in plaintext.
- Bearer tokens are random 256-bit values; only SHA-256 hashes stored; expiry + revocation.
- Rate limiting on login/register/tracking/contact/booking.
- All SQL uses PDO prepared statements; no user input interpolated into SQL (only validated ints used for LIMIT/OFFSET).
- Validation via central `Validator` + business rules in services; field-level error responses.
- Upload validation: PDF extension + MIME (`finfo`) + size limit; randomized file names; stored privately; served only through authorised download endpoints.
- Authorization enforced in PHP on every protected route (role + permission + resource ownership); collection staff scoping enforced in queries and services.
- Audit logging for sensitive actions; generic production errors (`APP_DEBUG=false`); logs stored server-side.
- CORS only enabled for configured dev origins; production is same-origin (no cross-origin requirement).
- No live payment gateway integration or credentials. Temporary QA simulation (`PAYMENT_MODE=simulation`) can mark COD/Card/Pay Now as paid with a `SIM-` reference and explicit SIMULATED note; it is disabled by default and blocked in production unless `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=true` is explicitly set. Real money is never collected by this application.

---

## Update — 25 December 2026: pricing, single-lab home collection, cart & hero

> This section supersedes earlier multi-centre (`test_centers`, `test_center` role, `centers.*` permissions, `/public/test-centers`) references above. Avinya Diagnostics operates **one laboratory**.

### Pricing permissions & fields
- New permissions: `pricing.view`, `pricing.manage` (granted to `super_admin`, `lab_admin` only). `pricing.manage` is required to send pricing fields on test create/update or call bulk pricing.
- `tests` pricing columns: `net_amount`, `standard_amount`, `markup_percent` (default 50), `price` = **Selling Amount**, `profit_amount`, `profit_margin_percent`, `discount_amount`, `discount_percent`, `pricing_status` (`valid` | `below_minimum_margin` | `incomplete`).
- `GET /admin/tests` / `GET /admin/tests/{id}` include pricing columns only for roles with `pricing.view`; otherwise internal fields (`net_amount`, `markup_percent`, `profit_amount`, `profit_margin_percent`, `pricing_status`) are stripped.
- Filters on `GET /admin/tests`: `pricing_status=valid|below_minimum_margin|incomplete`, `margin_below=1`, `no_discount=1`, `above_standard=1`, `pricing_issues=1`; `sort=margin_asc|margin_desc|discount_desc|name|price_asc|price_desc`.
- `POST /admin/tests/bulk-pricing` (`pricing.manage`) — body `{ ids: [..], markup_percent }`; recalculates selling/margin; skips tests without net amount or below 20% margin and reports them.
- Validation (`422`): saving any priced test with gross margin < 20% is blocked; publishing (`status=active`) a test without a Net Amount is blocked (legacy active tests without a cost may still be saved if their pricing is not changed).
- Public responses (`/public/tests`, `/public/tests/{id}`, `/public/home`, `/public/packages`, `/public/cart/validate`) expose `price`/`selling_amount`, `standard_amount`, `discount_amount`, `discount_percent`, `discount_available` only — never net, markup, profit or margin.

### Cart & booking
- `POST /public/cart/validate` — body `{ test_ids: [], package_ids: [] }` → current selling/standard/discount pricing and availability; `missing` lists unavailable items.
- `POST /patient/appointments` and `POST /admin/appointments` no longer accept `test_center_id`. Home collection requires structured address (`address_flat`, `address_area`, `address_city`, `address_state`, `address_pincode` — 6-digit PIN `^[1-9][0-9]{5}$`), `contact_mobile`; optional `contact_name`, `alternate_mobile`, `address_building`, `address_street`, `latitude`, `longitude`. Legacy `collection_address` text is still accepted when no structured fields are supplied.
- New appointment statuses: `collector_on_the_way`, `collector_arrived` (home collection only; require an assigned collection agent).
- Booking on a blocked date returns `422`; slot/daily capacity is global (no centre).
- `POST /admin/appointments/{id}/reschedule` (`appointments.manage` or `appointments.status`) — body `{ appointment_date, time_slot_id }` (+ optional address/instructions). Validates capacity + blocked dates, appends a status-history entry `Rescheduled to …` and notifies the patient.
- `GET /admin/home-collections` — home collection bookings (`appointments.view`; collection staff see their own); filters: `search, status, payment_status, date_from, date_to, agent_id, unassigned`. Admin list filters also support `collection_method` and `unassigned`.
- `PUT /admin/appointments/{id}` update payload no longer includes `test_center_id`.

### Blocked dates & laboratory settings
- `GET /admin/blocked-dates` (`settings.view`), `POST /admin/blocked-dates` `{ blocked_date, reason? }`, `DELETE /admin/blocked-dates/{id}` (`settings.manage`).
- `GET /public/time-slots?date=YYYY-MM-DD` no longer takes `test_center_id`; response adds `blocked` and `blocked_reason`.
- New settings keys: `lab_operating_hours` (public), `report_contact_info` (admin only).

### Sample collectors & samples
- `GET /admin/collectors` (`users.view` or `appointments.view`) — collectors with `assigned_count`, `upcoming_count`, `pending_count`, `completed_count`. Collector accounts are created/edited through `/admin/users` with the `collection_staff` role.
- `POST /admin/samples/{id}/status` accepts optional `handover_notes`; when status is `received_at_lab` the sample records `handover_notes`, `handed_over_at`, `handed_over_by_user_id`.
- Collection staff may call `POST /admin/appointments/{id}/status` with `collector_on_the_way`, `collector_arrived` or `sample_collected` **for their own assigned appointments** (other statuses return `403`).
- Public tracking response replaces `test_center` with `laboratory { name, address, phone, operating_hours }`.

### Dashboard
- `GET /admin/dashboard` cards: Total Tests, Total Bookings, Today's Bookings, Upcoming Home Collections, Pending Collections, Completed Collections, Samples Received, Reports Ready, Total Revenue (Paid), Pricing Issues, Tests Below Minimum Margin (pricing cards only for `pricing.view`).

### Removed endpoints
- `GET /public/test-centers`, `/admin/test-centers` (all methods), `centers.view`, `centers.manage`, and the `test_center` role.

### Notifications
In-app notifications only (no email/SMS/WhatsApp provider is configured): booking confirmation, collector assignment (patient + collector), reschedule, status changes (includes on-the-way, arrived, sample collected, report ready) and cancellation.

---

## Update — 26 December 2026: bulk diagnostic test import

Permissions: `GET template`, `GET history`, `GET {id}/errors` require `tests.manage`; `POST preview` and `POST import` require `tests.manage` **and** `pricing.manage` (admins only). Import is rate-limited to 30 / 10 min per admin.

| Endpoint | Description |
|---|---|
| `GET /api/admin/tests/import/template?format=csv\|xlsx` | Download the import template (headers + `[EXAMPLE]` row; XLSX also has an Instructions sheet). |
| `POST /api/admin/tests/import/preview` | Multipart `file` (.csv/.xlsx, max 5 MB / 5000 rows) + optional `mapping` (JSON field → column index or header name), `strategy` (`skip\|update\|new`), `update_fields` (JSON array), `confirm_pricing_update`, `confirm_new_duplicates`, `row_actions` (JSON `{row: skip\|update\|new}`). Read-only: returns headers, mapping, field list, summary counts, and every evaluated row (classification `valid\|review\|invalid\|duplicate`, errors, warnings, computed pricing, duplicate match, `resolved_action`, `final_code`). |
| `POST /api/admin/tests/import` | Same multipart fields — confirms the import. Returns `import_id`, counts (imported/updated/skipped/failed/categories_created), status and error rows (first 200; full report downloadable). |
| `GET /api/admin/tests/import/history?page=&per_page=` | Import history (id, filename, file_type, duplicate_strategy, uploaded_by_name, counts, status, dates, has_errors). |
| `GET /api/admin/tests/import/{id}/errors` | Download the stored error/outcome report (CSV). |

Rules: selling/discount are always recalculated by `PricingService` (uploaded values compared and ignored); missing Net Amount → incomplete inactive draft; missing Standard Amount → inactive draft; margin < 20% → invalid row; duplicates matched by Test Code then normalised Test Name (and in-file); `Update Existing Tests` only changes selected fields (empty cells never clear values; pricing fields require explicit confirmation); `Import as New` requires confirmation and suffixes colliding codes. New column `tests.sample_requirements` (nullable) is exposed on the public test detail. See `TEST_IMPORT_IMPLEMENTATION.md`.
