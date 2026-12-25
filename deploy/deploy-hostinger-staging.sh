#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Deploy the Avinya Diagnostics staging release to Hostinger shared hosting.
#
# Required environment:
#   HOSTINGER_SSH_HOST   Hostinger SSH host/IP (e.g. 82.112.239.95)
#   HOSTINGER_SSH_USER   Hostinger SSH user (e.g. u382139760)
#   HOSTINGER_SSH_PORT   optional, default 65002
#   STAGING_ROOT         domain root on Hostinger, e.g.
#                        /home/u382139760/domains/staging.example.com
#                        (public_html/ is inside it; .env and storage/ stay beside it)
#   STAGING_URL          public URL, e.g. https://staging.example.com
#   DB_NAME, DB_USER, DB_PASS  database created in Hostinger hPanel
#                        (DB_HOST defaults to localhost, DB_PORT 3306)
#
# Optional:
#   SKIP_BUILD=1          reuse existing hostinger-release/
#   STAGING_SEED_DEMO=true  import schema.sql + seeders.sql on first deploy
#   STAGING_FORCE_ENV=true  overwrite remote .env with the provided DB settings
#   STAGING_NOINDEX=true    disallow search engines on staging
# ---------------------------------------------------------------------------
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  echo "==> Building Hostinger release"
  bash deploy/build-hostinger.sh
fi

: "${HOSTINGER_SSH_HOST:?Set HOSTINGER_SSH_HOST}"
: "${HOSTINGER_SSH_USER:?Set HOSTINGER_SSH_USER}"
HOSTINGER_SSH_PORT="${HOSTINGER_SSH_PORT:-65002}"
: "${STAGING_ROOT:?Set STAGING_ROOT (e.g. /home/uXXXX/domains/staging.example.com)}"
: "${STAGING_URL:?Set STAGING_URL (e.g. https://staging.example.com)}"
: "${DB_NAME:?Set DB_NAME}"
: "${DB_USER:?Set DB_USER}"
: "${DB_PASS:?Set DB_PASS}"

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-3306}"
STAGING_SEED_DEMO="${STAGING_SEED_DEMO:-true}"
STAGING_NOINDEX="${STAGING_NOINDEX:-true}"
STAGING_FORCE_ENV="${STAGING_FORCE_ENV:-false}"

STAGING_ROOT="${STAGING_ROOT%/}"
STAGING_URL="${STAGING_URL%/}"
if [[ "$STAGING_ROOT" != /home/* || "$STAGING_ROOT" == *".."* ]]; then
  echo "STAGING_ROOT must be an absolute /home/... path." >&2
  exit 1
fi
if [[ ! -d hostinger-release/public_html ]]; then
  echo "hostinger-release/public_html is missing; build failed." >&2
  exit 1
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
release_id="${GITHUB_SHA:-$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)}"
release_id="${release_id:0:12}"
archive="$tmp/avinya-staging-${release_id}.tar.gz"
tar -czf "$archive" -C hostinger-release .

env_local="$tmp/staging.env"
{
  echo "APP_ENV=production"
  echo "APP_DEBUG=false"
  echo "APP_TIMEZONE=Asia/Kolkata"
  echo "DB_HOST=$DB_HOST"
  echo "DB_PORT=$DB_PORT"
  echo "DB_NAME=$DB_NAME"
  echo "DB_USER=$DB_USER"
  echo "DB_PASS=$DB_PASS"
  echo "STORAGE_PATH=$STAGING_ROOT/storage"
  echo "TOKEN_TTL_DAYS=7"
  echo "CORS_ALLOWED_ORIGINS="
  echo "MAX_REPORT_UPLOAD_BYTES=5242880"
} > "$env_local"
chmod 600 "$env_local"

ssh_opts=(-p "$HOSTINGER_SSH_PORT" -o BatchMode=yes -o StrictHostKeyChecking=accept-new)
scp_opts=(-P "$HOSTINGER_SSH_PORT" -o BatchMode=yes -o StrictHostKeyChecking=accept-new)
target="$HOSTINGER_SSH_USER@$HOSTINGER_SSH_HOST"
remote_tmp="/home/$HOSTINGER_SSH_USER/avinya-staging-upload-$$"

cleanup_remote() {
  ssh "${ssh_opts[@]}" "$target" "rm -rf '$remote_tmp'" >/dev/null 2>&1 || true
}

echo "==> Uploading release to $HOSTINGER_SSH_HOST:$remote_tmp"
ssh "${ssh_opts[@]}" "$target" "rm -rf '$remote_tmp' && mkdir -p '$remote_tmp'"
scp "${scp_opts[@]}" "$archive" "$target:$remote_tmp/release.tar.gz"
scp "${scp_opts[@]}" "$env_local" "$target:$remote_tmp/.env.deploy"

echo "==> Deploying to $STAGING_ROOT"
if ! ssh "${ssh_opts[@]}" "$target" bash -s -- \
  "$STAGING_ROOT" "$remote_tmp" "$STAGING_SEED_DEMO" "$STAGING_FORCE_ENV" "$STAGING_NOINDEX" "$release_id" <<'REMOTE_DEPLOY'
set -Eeuo pipefail
root="$1"; upload="$2"; seed_demo="$3"; force_env="$4"; noindex="$5"; release="$6"
archive="$upload/release.tar.gz"; env_src="$upload/.env.deploy"
stage="$root/.deploy-$$"

cleanup() { rm -rf "$upload" "$stage"; }
trap cleanup EXIT

if [[ "$root" == "/" || "$root" != /home/* || "$root" == *".."* ]]; then
  echo "Unsafe staging root: $root" >&2
  exit 1
fi
mkdir -p "$root" "$root/storage/reports" "$root/storage/tmp"
mkdir -p "$stage"
tar -xzf "$archive" -C "$stage"

for required in public_html/index.html public_html/.htaccess public_html/api/index.php public_html/api/.htaccess schema.sql seeders.sql; do
  [[ -s "$stage/$required" ]] || { echo "Missing release file: $required" >&2; exit 1; }
done

# Environment file: keep outside public_html; create once, preserve later unless forced.
env_created=0
if [[ ! -f "$root/.env" || ! -s "$root/.env" || "$force_env" == "true" ]]; then
  install -m 600 "$env_src" "$root/.env"
  env_created=1
fi
rm -f "$env_src"

# Parse DB settings from remote .env (supports quoted values).
mapfile -t dbvals < <(php -r '
$path = $argv[1];
$e = [];
foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
  $line = trim($line);
  if ($line === "" || str_starts_with($line, "#")) continue;
  $p = strpos($line, "=");
  if ($p === false) continue;
  $k = trim(substr($line, 0, $p));
  $v = trim(substr($line, $p + 1));
  if (strlen($v) >= 2) {
    $f = $v[0]; $l = $v[strlen($v) - 1];
    if (($f === "\"" && $l === "\"") || ($f === "\x27" && $l === "\x27")) $v = substr($v, 1, -1);
  }
  $e[$k] = $v;
}
echo ($e["DB_HOST"] ?? "localhost"), "\n", ($e["DB_PORT"] ?? "3306"), "\n", ($e["DB_NAME"] ?? ""), "\n", ($e["DB_USER"] ?? ""), "\n", ($e["DB_PASS"] ?? ""), "\n";
' "$root/.env")
db_host="${dbvals[0]:-localhost}"
db_port="${dbvals[1]:-3306}"
db_name="${dbvals[2]:-}"
db_user="${dbvals[3]:-}"
db_pass="${dbvals[4]:-}"
if [[ -z "$db_name" || -z "$db_user" ]]; then
  echo "DB_NAME/DB_USER missing in $root/.env" >&2
  exit 1
fi

umask 077
cnf="$upload/my.cnf"
{
  echo "[client]"
  echo "host=$db_host"
  echo "port=$db_port"
  echo "user=$db_user"
  echo "password=\"${db_pass//\"/\\\"}\""
  echo "database=$db_name"
} > "$cnf"
MYSQL=(mysql --defaults-extra-file="$cnf")

if ! "${MYSQL[@]}" -e "SELECT 1" >/dev/null 2>&1; then
  echo "Could not connect to Hostinger MySQL database '$db_name' as '$db_user'." >&2
  exit 1
fi

table_count=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'appointments'")

# Apply every database/migrations/*.sql that is not yet recorded in schema_migrations.
run_pending_migrations() {
  local dir="$1"
  [[ -d "$dir" ]] || return 0
  for f in "$dir"/*.sql; do
    [[ -f "$f" ]] || continue
    local name applied
    name="$(basename "$f")"
    applied=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM schema_migrations WHERE filename = '${name//\'/\'\'}'")
    if [[ "$applied" == "0" ]]; then
      echo "==> Applying migration $name"
      "${MYSQL[@]}" < "$f"
    fi
  done
}

if [[ "$table_count" == "0" ]]; then
  echo "==> Empty database detected: importing schema.sql"
  "${MYSQL[@]}" < "$stage/schema.sql"
  if [[ "$seed_demo" == "true" ]]; then
    echo "==> Importing fictional staging demo data (seeders.sql)"
    "${MYSQL[@]}" < "$stage/seeders.sql"
  fi
  # seeders.sql records migrations 001-006 as applied (they are part of schema.sql);
  # any remaining data migrations (e.g. 007 price-list import) are applied here.
  run_pending_migrations "$stage/database/migrations"
else
  echo "==> Existing database detected: applying pending migrations"
  has_migrations_table=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'schema_migrations'")
  if [[ "$has_migrations_table" == "0" ]]; then
    echo "==> Bootstrapping schema_migrations for a database created before migration tracking"
    "${MYSQL[@]}" -e "CREATE TABLE IF NOT EXISTS schema_migrations (filename VARCHAR(190) NOT NULL, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (filename)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;"
    has_crm=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'crm_leads'")
    if [[ "$has_crm" != "0" ]]; then
      "${MYSQL[@]}" -e "INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_001_crm_schema.sql'), ('2026_12_25_002_crm_demo_data.sql');"
    fi
    has_pricing_col=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tests' AND column_name = 'net_amount'")
    if [[ "$has_pricing_col" != "0" ]]; then
      "${MYSQL[@]}" -e "INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_003_roles_test_centers.sql'), ('2026_12_25_004_pricing_fields.sql');"
    fi
  fi
  # Migration 003 only ran on the retired multi-centre model. If its markers are absent
  # (fresh single-lab schema) never re-apply it; otherwise mark it applied so it is skipped.
  has_center_col=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'appointments' AND column_name = 'test_center_id'")
  has_center_table=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'test_centers'")
  has_pricing_col=$("${MYSQL[@]}" -N -B -e "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tests' AND column_name = 'net_amount'")
  if [[ "$has_center_col" != "0" || "$has_center_table" != "0" || "$has_pricing_col" != "0" ]]; then
    "${MYSQL[@]}" -e "INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_003_roles_test_centers.sql');"
  fi
  run_pending_migrations "$stage/database/migrations"
fi

# Metadata kept beside public_html for reference/migrations.
cp "$stage/schema.sql" "$root/schema.sql"
cp "$stage/seeders.sql" "$root/seeders.sql"
[[ -f "$stage/.env.example" ]] && cp "$stage/.env.example" "$root/.env.example"
if [[ -d "$stage/database/migrations" ]]; then
  mkdir -p "$root/database/migrations"
  cp -R "$stage/database/migrations/." "$root/database/migrations/"
fi
if [[ -d "$stage/storage" ]]; then
  cp -R "$stage/storage/." "$root/storage/"
fi

# Swap public_html, keeping the immediately previous release for rollback.
newdoc="$root/public_html.new"
olddoc="$root/public_html.prev"
rm -rf "$newdoc" "$olddoc"
mv "$stage/public_html" "$newdoc"
mkdir -p "$newdoc/api/logs"
if [[ -d "$root/public_html" ]]; then
  mv "$root/public_html" "$olddoc"
fi
mv "$newdoc" "$root/public_html"

# Staging privacy + permissions.
if [[ "$noindex" == "true" ]]; then
  printf 'User-agent: *\nDisallow: /\n' > "$root/public_html/robots.txt"
  if ! grep -q 'X-Robots-Tag' "$root/public_html/.htaccess" 2>/dev/null; then
    printf '\n# Staging privacy\n<IfModule mod_headers.c>\n  Header set X-Robots-Tag "noindex, nofollow"\n</IfModule>\n' >> "$root/public_html/.htaccess"
  fi
fi
find "$root/public_html" -type d -exec chmod 755 {} +
find "$root/public_html" -type f -exec chmod 644 {} +
chmod 755 "$root/public_html/api/logs" "$root/storage/reports" "$root/storage/tmp"
chmod 600 "$root/.env"
printf '%s\n' "$release" > "$root/.release"
echo "env_created=$env_created"
REMOTE_DEPLOY
then
  cleanup_remote
  exit 1
fi

echo "==> Smoke testing $STAGING_URL"
code="000"
for _ in 1 2 3 4 5 6 7 8 9 10; do
  code="$(curl -sS -o "$tmp/health.json" -w '%{http_code}' --max-time 15 "$STAGING_URL/api/health" || true)"
  if [[ "$code" == "200" ]]; then
    break
  fi
  sleep 3
done

if [[ "$code" != "200" ]]; then
  echo "Health check failed at $STAGING_URL/api/health (HTTP $code). Response:" >&2
  cat "$tmp/health.json" 2>/dev/null >&2 || true
  echo "Rolling back public_html..." >&2
  ssh "${ssh_opts[@]}" "$target" bash -s -- "$STAGING_ROOT" <<'REMOTE_ROLLBACK' || true
set -Eeuo pipefail
root="$1"
if [[ -d "$root/public_html.prev" ]]; then
  rm -rf "$root/public_html"
  mv "$root/public_html.prev" "$root/public_html"
  echo "Rolled back public_html."
fi
REMOTE_ROLLBACK
  cleanup_remote
  exit 1
fi

home_code="$(curl -sS -o "$tmp/home.html" -w '%{http_code}' --max-time 15 "$STAGING_URL/" || true)"
meta_code="$(curl -sS -o "$tmp/meta.json" -w '%{http_code}' --max-time 15 "$STAGING_URL/api/public/meta" || true)"
if [[ "$home_code" != "200" || "$meta_code" != "200" ]]; then
  echo "Smoke test failed: home=$home_code api/public/meta=$meta_code" >&2
  cleanup_remote
  exit 1
fi

cleanup_remote
echo "Health: $(cat "$tmp/health.json")"
echo "Home HTTP $home_code · /api/public/meta HTTP $meta_code"
echo "==> Staging deployed: $STAGING_URL"
