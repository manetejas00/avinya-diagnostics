# Avinya Ecosystem Integration (v1)

Avinya Diagnostics stays an independent application, database and deployment. It exposes a read-only, server-to-server catalogue API for the Avinya Care Foundation website.

## Diagnostics API (server-to-server only)

Base: `https://diagnostics.avinyacarefoundation.org/api`

- `GET /api/v1/integration/health` — connectivity check
- `GET /api/v1/integration/tests` — sanitized public test catalogue
- `GET /api/v1/integration/packages` — sanitized public health packages

Authentication: `X-Integration-Key: <INTEGRATION_API_KEY>` header (or Bearer token). The key lives only in server environment variables (`.env`), never in frontend code. Rate limited. No patient, report, payment or internal margin fields are exposed.

## Environment

```
INTEGRATION_API_KEY=<long-random-secret>
CORS_ALLOWED_ORIGINS=https://avinyacarefoundation.org,https://www.avinyacarefoundation.org
```

## Foundation linking

The Diagnostics website links users to the foundation (separate organisation) for awareness, financial assistance, camps, donations and membership at `/ngo-support` and footer links. Donations and diagnostic payments remain completely separate.

## Scope not yet implemented (needs approval)

Referral creation, subsidy validation/redemption and booking-status webhooks require an approved subsidy policy, database migrations on both platforms, idempotency/replay storage and finance sign-off. They are intentionally not fabricated here.
