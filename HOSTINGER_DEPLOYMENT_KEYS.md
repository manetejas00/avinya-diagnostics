# Hostinger Deployment Keys & Connection Details – Avinya Diagnostics

**⚠️ SECURITY NOTICE:** Private SSH key files are stored locally and **must never be committed to the repository**. The key files exist at the paths listed below and are configured as GitHub Actions secrets for production deployment. For local development, use the key files listed; for CI/CD, use the GitHub repository secrets.

---

## Local Development SSH Keys

| Description | Path |
|---|---|
| Diagnostics deployment ED25519 private key | `C:\Users\Tejas\AppData\Local\Temp\opencode\avinya-hostinger-deploy-20270102` |
| Public key (for reference) | `C:\Users\Tejas\AppData\Local\Temp\opencode\avinya-hostinger-deploy-20270102.pub` |
| SSH known hosts (fingerprint validation) | `C:\Users\Tejas\AppData\Local\Temp\opencode\avinya-hostinger-known-hosts` |

**Key fingerprint:** `SHA256:VHXfqiVv+/WBgz54fHpAkhH0ZZPuA1+bDXGTBa98fDo`

*(Same key pair is used for both Foundation and Diagnostics repos.)*

---

## Hostinger Connection Details

| Parameter | Value |
|---|---|
| Server IP | `82.112.239.95` |
| SSH Port | `65002` |
| SSH Username | `u382139760` |
| Target directory (Diagnostics nested path) | `domains/avinyacarefoundation.org/public_html/diagnostics` |
| Parent web root (shared with Foundation) | `domains/avinyacarefoundation.org/public_html` |
| Diagnostics environment file | `domains/avinyacarefoundation.org/diagnostics.env` |

**Manual SSH command (for reference):**
```bash
ssh -p 65002 -i C:/Users/Tejas/AppData/Local/Temp/opencode/avinya-hostinger-deploy-20270102 \
  -o BatchMode=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile=C:/Users/Tejas/AppData/Local/Temp/opencode/avinya-hostinger-known-hosts \
  u382139760@82.112.239.95
```

---

## GitHub Actions Secrets (Production)

These are configured as repository secrets and should **not** be in this file. They are set in the GitHub repo settings:

| Secret Name | Value |
|---|---|
| `PROD_SSH_PRIVATE_KEY` | (Diagnostics key, stored as GitHub secret) |
| `PROD_SSH_HOST` | `82.112.239.95` |
| `PROD_SSH_PORT` | `65002` |
| `PROD_SSH_USER` | `u382139760` |
| `PROD_PATH` | `/home/u382139760/domains/avinyacarefoundation.org/public_html/diagnostics` |

---

## Auto-Development / Local Server Setup

For local development without pushing to Hostinger:

```bash
# From the diagnostics repo root
npm.cmd run build                    # generates out/ static export (236 pages)
# Serve locally:
npx.cmd serve out -l 4174            # http://127.0.0.1:4174

# WhatsApp number is injected from GitHub Actions vars:
# NEXT_PUBLIC_WHATSAPP_NUMBER=917447441116
```

---

## Directory Structure on Hostinger

The Diagnostics site deploys into a **nested path** under the same hosting account as Foundation:

```
domains/avinyacarefoundation.org/public_html/
├── index.html           ← Foundation homepage (deployed by Foundation workflow)
├── .htaccess            ← Apache rewrites
├── .env                 ← Environment variables
├── api/                ← PHP API adapters
├── data/               ← Seed & runtime data
├── storage/            ← Uploads, logs, bookings
├── diagnostics/        ← Nested Diagnostics site (deployed by Diagnostics workflow)
│   ├── index.html
│   ├── .htaccess
│   ├── api/
│   ├── storage/
│   └── ...
└── ...
```

**Important:** The production workflow (`deploy-production.yml`) includes a path check:
```bash
case "$PROD_PATH" in
  *diagnostics*) ;;  # must contain 'diagnostics' to avoid deploying to wrong site
  *) echo "PROD_PATH must contain 'diagnostics'"; exit 1 ;;
esac
```

---

## Key Management Reminders

- **Never** add the private key `.ed25519` files to git or GitHub (they are in temp paths and excluded from git).
- **Do** keep the key files on the local machine used for deployment.
- **Do** rotate keys if exposure is suspected; new keys can be generated with `ssh-keygen -t ed25519 -f <path> -N ""`.
- **Do** test SSH connectivity before each deployment using the command above.
- **Do** use GitHub Actions secrets for production CI/CD; the local key files are for manual/edge-case use only.
- **Do** be aware that both Foundation and Diagnostics share the same server/IP/port but deploy to **different nested paths**. The `PROD_PATH` secret distinguishes which site receives the rsync.

---
*Last updated: 2027-01-02*