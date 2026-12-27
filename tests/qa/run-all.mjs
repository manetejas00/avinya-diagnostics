// API QA orchestrator: runs auth, public, booking, admin, security and performance
// suites in-process against the local API and MySQL database.
//
// Usage:
//   node tests/qa/run-all.mjs
// Env:
//   QA_API_BASE (default http://127.0.0.1:8000/api)
//   QA_RUN_ID   (default generated)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BASE, DB_NAME, RUN, RUN_ID, ctx, summarize, saveResults, ensureDirs, RESULTS_DIR, sql, sqlInt,
} from './lib.mjs';
import { runAuthSuite } from './suite-auth.mjs';
import { runPublicSuite } from './suite-public.mjs';
import { runBookingSuite } from './suite-booking.mjs';
import { runAdminSuite } from './suite-admin.mjs';
import { runSecuritySuite } from './suite-security.mjs';
import { runPerfSuite } from './suite-perf.mjs';

const SUITES = [
  ['auth', runAuthSuite],
  ['public', runPublicSuite],
  ['booking', runBookingSuite],
  ['admin', runAdminSuite],
  ['security', runSecuritySuite],
  ['perf', runPerfSuite],
];

function clearRateLimits() {
  sql('DELETE FROM rate_limits');
}

async function checkServer() {
  try {
    const res = await fetch(`${BASE}/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    console.error(`API server not reachable at ${BASE} (${e.message}).`);
    console.error('Start it with: php -S 127.0.0.1:8000 -t backend backend/router.php');
    process.exit(2);
  }
}

async function main() {
  ensureDirs();
  await checkServer();
  const startedAt = new Date();
  console.log(`QA run ${RUN_ID} against ${BASE} (db ${DB_NAME}) at ${startedAt.toISOString()}\n`);

  // Registration/contact/login limits are per IP. Reset buckets between suites so each
  // suite starts isolated; each suite still verifies rate-limit behaviour itself.
  clearRateLimits();

  const before = RUN.cases.length;
  for (const [name, fn] of SUITES) {
    console.log(`\n=== Suite: ${name} ===`);
    const suiteStart = Date.now();
    try {
      await fn();
    } catch (err) {
      RUN.cases.push({
        id: `SUITE-${name.toUpperCase()}`,
        module: `Suite ${name}`,
        type: 'harness',
        scenario: `${name} suite completed without harness error`,
        preconditions: 'n/a',
        steps: `Run ${name} suite`,
        expected: 'Suite completes',
        status: 'FAIL',
        actual: `Suite aborted: ${err.message}`,
        evidence: err.stack ? String(err.stack).split('\n').slice(0, 3).join(' | ') : '',
        bug: '', durationMs: Date.now() - suiteStart, severity: 'Critical',
      });
      console.log(`  suite error: ${err.message}`);
    }
    console.log(`--- ${name}: ${RUN.cases.length - before} cumulative cases, suite took ${((Date.now() - suiteStart) / 1000).toFixed(1)}s`);
    clearRateLimits();
  }

  const summary = summarize();
  const outPath = saveResults('api-results');
  const meta = {
    runId: RUN_ID,
    apiBase: BASE,
    db: DB_NAME,
    startedAt: RUN.startedAt,
    finishedAt: RUN.finishedAt,
    durationSeconds: Math.round((Date.now() - startedAt.getTime()) / 1000),
    summary,
    byModule: Object.fromEntries(
      Object.entries(
        RUN.cases.reduce((acc, c) => {
          const m = acc[c.module] || (acc[c.module] = { total: 0, PASS: 0, FAIL: 0, BLOCKED: 0 });
          m.total += 1;
          m[c.status] = (m[c.status] || 0) + 1;
          return acc;
        }, {})
      ).sort((a, b) => a[0].localeCompare(b[0]))
    ),
    created: ctx.created,
    reportFiles: ctx.reportFiles,
    qaPatients: ctx.qaPatients,
    auditSummary: ctx.auditSummary || null,
    perf: ctx.perf || null,
  };
  writeFileSync(join(RESULTS_DIR, 'api-summary.json'), JSON.stringify(meta, null, 2));

  console.log(`\n===== SUMMARY (${RUN_ID}) =====`);
  console.log(JSON.stringify(summary, null, 2));
  const failed = RUN.cases.filter((c) => c.status === 'FAIL');
  if (failed.length) {
    console.log('\nFAILED CASES:');
    for (const c of failed) console.log(`- ${c.id} [${c.severity || '-'}] ${c.scenario}\n    ${String(c.actual).slice(0, 400)}`);
  }
  const blockedCases = RUN.cases.filter((c) => c.status === 'BLOCKED');
  if (blockedCases.length) {
    console.log('\nBLOCKED CASES:');
    for (const c of blockedCases) console.log(`- ${c.id} ${c.scenario} -> ${c.actual}`);
  }
  console.log(`\nResults saved: ${outPath}`);
  console.log(`Run ID: ${RUN_ID}`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((err) => {
  console.error('Fatal harness error:', err);
  process.exit(2);
});
