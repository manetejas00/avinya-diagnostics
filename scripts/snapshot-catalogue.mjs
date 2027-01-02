/**
 * Builds content/catalogue.snapshot.json from the public Diagnostics API.
 *
 * Read-only: only public GET endpoints (/public/*) are called. The snapshot is
 * meant for static export generation, search and detail pages. When DIAG_API_URL
 * is unavailable, the existing snapshot file (if any) is kept.
 *
 * Usage:
 *   node scripts/snapshot-catalogue.mjs                       (uses live public API)
 *   DIAG_API_URL=http://127.0.0.1:8000/api node scripts/...   (local API)
 *   DIAG_SNAPSHOT_SKIP_FETCH=1 node scripts/...               (keep current snapshot)
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(root, 'content', 'catalogue.snapshot.json');
const BASE = (process.env.DIAG_API_URL || 'https://diagnostics.avinyacarefoundation.org/api').replace(/\/$/, '');
const SKIP = process.env.DIAG_SNAPSHOT_SKIP_FETCH === '1';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

async function getJson(pathname) {
  const res = await fetch(`${BASE}${pathname}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${pathname} -> HTTP ${res.status}`);
  const json = await res.json();
  return json?.data ?? json;
}

function pickTest(t, detail) {
  const src = { ...(t || {}), ...(detail || {}) };
  const slug = `${slugify(src.name)}${src.code ? `-${slugify(src.code)}` : ''}`;
  return {
    id: src.id,
    slug,
    code: src.code || null,
    name: src.name || '',
    category_name: src.category_name || null,
    category_slug: src.category_slug || null,
    description: src.description || null,
    what_it_does: src.what_it_does || null,
    why_it_is_done: src.why_it_is_done || null,
    how_it_is_done: src.how_it_is_done || null,
    sample_type: src.sample_type || null,
    sample_requirements: src.sample_requirements || null,
    preparation_instructions: src.preparation_instructions || null,
    report_turnaround_hours: src.report_turnaround_hours ?? null,
    selling_amount: src.selling_amount ?? src.price ?? null,
    price: src.price ?? src.selling_amount ?? null,
    standard_amount: src.standard_amount ?? null,
    discount_amount: src.discount_amount ?? null,
    discount_percent: src.discount_percent ?? null,
    discount_available: Boolean(src.discount_available),
    home_collection_available: Boolean(src.home_collection_available),
    is_popular: Boolean(src.is_popular),
  };
}

function pickPackage(p) {
  const slugValue = p.slug || `${slugify(p.name)}${p.id ? `-${p.id}` : ''}`;
  const items = Array.isArray(p.tests) ? p.tests : Array.isArray(p.items) ? p.items : Array.isArray(p.included_tests) ? p.included_tests : [];
  return {
    id: p.id,
    slug: slugValue,
    name: p.name || '',
    description: p.description || null,
    price: p.price ?? p.selling_amount ?? null,
    report_turnaround_hours: p.report_turnaround_hours ?? null,
    home_collection_available: Boolean(p.home_collection_available),
    is_popular: Boolean(p.is_popular),
    tests: items.map((t) => (typeof t === 'string' ? { name: t } : { id: t.id ?? null, name: t.name || t.test_name || '' })),
  };
}

async function main() {
  let previous = { generatedAt: null, categories: [], tests: [], packages: [] };
  try {
    previous = JSON.parse(await readFile(outFile, 'utf8'));
  } catch {
    /* first run */
  }

  if (SKIP) {
    await mkdir(path.dirname(outFile), { recursive: true });
    await writeFile(outFile, `${JSON.stringify(previous, null, 2)}\n`);
    console.log(`[snapshot] kept existing snapshot (${previous.tests?.length ?? 0} tests)`);
    return;
  }

  try {
    const categoriesData = await getJson('/public/categories');
    const categories = (categoriesData?.items || categoriesData || []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || null,
    }));

    const tests = [];
    const seen = new Set();
    for (let page = 1; page <= 30; page++) {
      const data = await getJson(`/public/tests?per_page=100&page=${page}`);
      const items = data?.items || [];
      if (!items.length) break;
      for (const t of items) {
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        tests.push(t);
      }
      const pagination = data?.pagination || {};
      const lastPage = Number(pagination.last_page || pagination.total_pages || 1);
      if (page >= lastPage) break;
      await sleep(120);
    }

    const detailed = [];
    for (const t of tests) {
      try {
        await sleep(80);
        const detail = await getJson(`/public/tests/${t.id}`);
        detailed.push(pickTest(t, detail));
      } catch {
        detailed.push(pickTest(t, null));
      }
    }

    const packagesData = await getJson('/public/packages?per_page=100');
    const pkgItems = packagesData?.items || packagesData || [];
    const packages = [];
    for (const p of pkgItems) {
      try {
        await sleep(80);
        const detail = await getJson(`/public/packages/${p.id}`);
        packages.push(pickPackage({ ...p, ...detail }));
      } catch {
        packages.push(pickPackage(p));
      }
    }

    const data = { source: BASE, categories, tests: detailed, packages };

    // Idempotency: the tracked snapshot is build input. When the catalogue data is
    // unchanged, preserve its original generatedAt so rebuilds do not create
    // timestamp-only working-tree churn. Only real data changes get a new stamp.
    const previousData =
      previous && typeof previous === 'object'
        ? {
            source: previous.source,
            categories: previous.categories,
            tests: previous.tests,
            packages: previous.packages,
          }
        : null;
    const unchanged =
      Boolean(previousData) && JSON.stringify(previousData) === JSON.stringify(data);

    await mkdir(path.dirname(outFile), { recursive: true });

    if (unchanged) {
      // Leave the tracked file byte-for-byte untouched (timestamp and line endings
      // included) so repeated builds never create timestamp/EOL-only churn.
      console.log(
        `[snapshot] unchanged (${detailed.length} tests, ${packages.length} packages, ${categories.length} categories); kept existing file`,
      );
    } else {
      const snapshot = { generatedAt: new Date().toISOString(), ...data };
      await writeFile(outFile, `${JSON.stringify(snapshot, null, 2)}\n`);
      console.log(
        `[snapshot] wrote ${detailed.length} tests, ${packages.length} packages, ${categories.length} categories`,
      );
    }
  } catch (error) {
    await mkdir(path.dirname(outFile), { recursive: true });
    if (!previous || !Array.isArray(previous.tests)) previous = { generatedAt: null, categories: [], tests: [], packages: [] };
    await writeFile(outFile, `${JSON.stringify(previous, null, 2)}\n`);
    console.warn(`[snapshot] API unavailable (${error.message}); kept existing snapshot with ${previous.tests.length} tests`);
  }
}

main();
