#!/usr/bin/env bash
# Assemble a Hostinger-friendly release folder:
#
#   hostinger-release/
#   ├── .env.example          -> copy to .env (outside public_html) and edit
#   ├── storage/reports/      -> private report files (outside public_html)
#   └── public_html/
#       ├── index.html, assets/, favicon.svg, robots.txt
#       ├── .htaccess          (SPA fallback + /api routing)
#       └── api/               (Core PHP REST API + its own .htaccess)
#
# Usage: bash deploy/build-hostinger.sh
# Optional: SITE_URL=https://your-domain.example bash deploy/build-hostinger.sh
# (also accepts STAGING_URL when invoked from deploy/deploy-hostinger-staging.sh)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/hostinger-release"

echo "==> Building Next.js static export (out/)"
cd "$ROOT"
SITE_URL="${SITE_URL:-${STAGING_URL:-}}" npm run build

echo "==> Assembling $OUT"
rm -rf "$OUT"
mkdir -p "$OUT/public_html/api" "$OUT/storage/reports" "$OUT/storage/tmp"

# Frontend static export (Next.js App Router, output: 'export')
cp -R "$ROOT/out/." "$OUT/public_html/"
cp "$ROOT/deploy/hostinger-public-htaccess" "$OUT/public_html/.htaccess"

# Backend API (runtime files only; scripts/logs/storage are excluded)
cp "$ROOT/backend/.htaccess" "$OUT/public_html/api/.htaccess"
cp "$ROOT/backend/index.php" "$OUT/public_html/api/index.php"
for dir in config controllers database helpers middleware models repositories routes services validators; do
  if [ -d "$ROOT/backend/$dir" ]; then
    cp -R "$ROOT/backend/$dir" "$OUT/public_html/api/$dir"
  fi
done
mkdir -p "$OUT/public_html/api/logs"
# Demo reports and templates must never be placed in the public API tree.
cp "$ROOT/.env.example" "$OUT/.env.example"
cp "$ROOT/database/schema.sql" "$OUT/schema.sql"
cp "$ROOT/database/seeders.sql" "$OUT/seeders.sql"
mkdir -p "$OUT/database/migrations"
cp -R "$ROOT/database/migrations/." "$OUT/database/migrations/"
if [ -d "$ROOT/database/data" ]; then
  mkdir -p "$OUT/database/data"
  cp -R "$ROOT/database/data/." "$OUT/database/data/"
fi
if [ -d "$ROOT/database/archive" ]; then
  mkdir -p "$OUT/database/archive"
  cp -R "$ROOT/database/archive/." "$OUT/database/archive/"
fi

# Placeholder files so empty folders survive upload
touch "$OUT/storage/reports/.gitkeep" "$OUT/storage/tmp/.gitkeep"

cat > "$OUT/README_RELEASE.txt" <<'TXT'
Avinya Diagnostics — Hostinger release package
==============================================

1. Verify the exact diagnostics-only document root before deploying. At the
   current Hostinger account it is domains/avinyacarefoundation.org/public_html/diagnostics;
   NEVER overwrite the Foundation site's parent public_html.
2. Keep configuration and private storage outside all web roots. The nested
   diagnostics layout loads domains/avinyacarefoundation.org/diagnostics.env.
3. This archive includes schema.sql and seeders.sql ONLY for review/reference.
   Do NOT import seeders.sql, and do NOT run schema.sql on a populated database:
   it contains DROP TABLE statements. Use a reviewed, backup-backed migration plan.
4. Preserve the API .htaccess alongside the root .htaccess. Verify /api/health,
   /api/public/tests, HTTPS, access denials, and real data before launch.
5. Configure genuine booking slots and an authorized admin separately. Never
   publish demo accounts, reports, invented operational claims, or credentials.
TXT

echo "==> Done. Release folder: $OUT"
du -sh "$OUT"
