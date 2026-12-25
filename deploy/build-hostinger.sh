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

echo "==> Building React production bundle"
cd "$ROOT"
SITE_URL="${SITE_URL:-${STAGING_URL:-}}" npm run build

echo "==> Assembling $OUT"
rm -rf "$OUT"
mkdir -p "$OUT/public_html/api" "$OUT/storage/reports" "$OUT/storage/tmp"

# Frontend static assets
cp -R "$ROOT/dist/." "$OUT/public_html/"
cp "$ROOT/deploy/hostinger-public-htaccess" "$OUT/public_html/.htaccess"

# Backend API (runtime files only; scripts/logs/storage are excluded)
cp "$ROOT/backend/.htaccess" "$OUT/public_html/api/.htaccess"
cp "$ROOT/backend/index.php" "$OUT/public_html/api/index.php"
for dir in config controllers database helpers middleware models repositories routes services validators; do
  if [ -d "$ROOT/backend/$dir" ]; then
    cp -R "$ROOT/backend/$dir" "$OUT/public_html/api/$dir"
  fi
done
mkdir -p "$OUT/public_html/api/logs" "$OUT/public_html/api/resources/demo"
cp -R "$ROOT/backend/resources/." "$OUT/public_html/api/resources/"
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

1. Upload the CONTENTS of public_html/ into your Hostinger public_html/ directory.
2. Keep storage/ and .env OUTSIDE public_html (e.g. /home/uXXXXXXX/storage and /home/uXXXXXXX/.env).
3. Copy .env.example to .env one level above public_html and fill in your Hostinger
   MySQL database credentials, APP_ENV=production, APP_DEBUG=false and STORAGE_PATH.
4. Import schema.sql then seeders.sql into your MySQL database (phpMyAdmin),
   then apply the data migrations in database/migrations/ in order:
   007 (real price-list catalogue), 010 (demo catalogue cleanup) and 011
   (final 61-test catalogue, all home-collection enabled; adds CB234 as a draft).
   For an EXISTING database, apply database/migrations/ files in order (only those
   not yet listed in the schema_migrations table).
   For demo data only; delete/replace demo accounts before going live.
5. Ensure storage/reports is writable (755) and public_html/api/logs is writable (755).
6. Enable SSL (HTTPS) in Hostinger hPanel.
7. Do NOT expose demo credentials anywhere on the public website.
TXT

echo "==> Done. Release folder: $OUT"
du -sh "$OUT"
