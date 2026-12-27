# Database Audit Report

**Date:** 2026-12-27
**Source:** checked-in `database/schema.sql`, `database/migrations/`, `database/seeders.sql`, and backend route/service code. **No production database connection, live schema read, or live row count was performed.**

## Current model inventory

The schema is MySQL/InnoDB and includes these key areas:

| Area | Tables / columns observed | Current purpose |
|---|---|---|
| Identity/RBAC | `roles`, `permissions`, `role_permissions`, `users`, `auth_tokens` | Staff/patient roles, permissions and hashed bearer-token lifecycle. |
| Patients/staff | `patients`, `patient_family_members`, `collection_staff` | Patient profile/family and collection staff. |
| Catalogue/pricing | `test_categories`, `tests`, `test_packages`, `test_package_items` | Lab test/category/package catalogue, pricing fields and package composition. |
| Scheduling | `time_slots`, `collection_blocked_dates`, `laboratory_settings`, `appointment_sequences` | Collection slots, blocked dates, business settings and references. |
| Booking/history | `appointments`, `appointment_tests`, `appointment_status_history` | Patient appointment, payment/status, item snapshots and status trail. `appointment_tests` carries item type/name/code/sample/price/discount snapshot fields. |
| Samples/reports | `sample_collections`, `sample_tracking`, `laboratory_samples`, `reports`, `report_files` | Collection lifecycle, lab processing and secure report versions. |
| Finance | `invoices`, `payments` | Invoice and payment status; payment method supports `cod`, `card`, `online`, `cash`, `pay_at_lab`; `payments.appointment_id` is unique in current schema. |
| Communications/operations | `notifications`, `contact_messages`, `faqs`, `audit_logs`, `rate_limits` | In-app notices, public contact, FAQ, audit, throttling. |
| CRM/import | `crm_lead_sequences`, `crm_leads`, `crm_activities`, `test_imports` | Website/CRM leads, follow-ups/activity and catalogue import. |

## Important existing safeguards

- InnoDB and foreign keys are used for core relationships.
- Patient and booking rows retain appointment item price/name snapshots; catalog edits should not rewrite past booking line items.
- Soft delete exists on selected catalogue and identity records.
- Payment simulation migration adds supported methods and a unique payment-per-appointment constraint; it does not create a live processor.
- RBAC is represented by role/permission mapping; new admin APIs must enforce server-side permission checks.

## Gaps for the requested partner platform

- No `partners`/`service_partners` table or partner category/type.
- No provider reference on `tests`, `test_packages`, `test_package_items`, or `appointment_tests` in the checked-in base schema.
- Existing `appointment_tests` does not snapshot provider key/name; existing appointments therefore cannot safely be assigned a provider by inferring today's mapping.
- `contact_messages`/`crm_leads` are general-purpose; no distinct eye-care enquiry or insurance-lead data, partner assignment, request-vs-confirmed status, or scoped workflow.
- No cancer-screening/awareness article model, eye-service/package model, insurance-product model, media table, or provider-specific audit relation.
- No donation ledger exists; keep NGO donation activity separate from payments if it is ever added.

## Recommended additive data design (not yet migrated)

1. If later authorized, `service_partners`: stable id/key, category (`laboratory`, `eye_hospital`, `insurance`), display name, official URL, approved logo path, description/content approval metadata, active state and created/updated timestamps. Do not model Avinya Care Foundation as a Diagnostics partner without separate governance approval.
2. Catalogue relationship: a partner mapping on each service/test; package-to-provider mapping must support multiple providers. Do not assume a mixed package has one provider.
3. Historical snapshots: add nullable provider id/key/name snapshot to booking line items and relevant enquiry rows. Preserve existing rows as **unknown** rather than backfill them from a current mapping without evidence.
4. Typed enquiries: eye and insurance requests should have separate type/status and assigned-provider snapshots, or separate tables when retention/access workflows differ. A form submission is not a confirmed hospital booking/policy.
5. Add permission codes only with a documented action matrix (e.g. partners.view/manage; eye_enquiries.view/manage; insurance_leads.view/manage). Gate all endpoint operations in PHP.
6. Use explicit currency and amount snapshots for partner-specific quotes only after business rules are supplied; never change current diagnostic price snapshots.
7. A migration should only create tables/columns and indexes, with guarded constraints/backfill; it must not import demo accounts, replace catalogue items, or rewrite catalogue prices.

## Data safety and migration gates

- `database/seeders.sql` is development/demo data and includes fixed IDs and a shared demo password. It is unsafe to replay against a populated production database.
- Existing migration runner may have side effects; inspect each runner path before invoking it on a live host.
- Before any production migration: obtain a verified backup, a read-only live table/row-count inventory, a disposable restore test, a reviewed idempotent migration, and explicit deployment authorization.
- Do not state the live production schema equals `database/schema.sql` without checking it.

## Audit status

**Repository schema review complete. Production/live database review is BLOCKED** because no safe read-only connection or authorized live DB inventory was made available in this task context.
