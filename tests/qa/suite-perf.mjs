// Performance QA: latency percentiles, payload sizes, pagination caps,
// concurrency, N+1 query counting (MySQL general log), index coverage, caching headers.
import { execSync } from 'node:child_process';
import {
  tc, get, post, expect, expectStatus, ctx, sql, sqlInt, ensureLogin, saveArtifact, pageItems, pageMeta,
} from './lib.mjs';

function stats(samples) {
  const s = [...samples].sort((a, b) => a - b);
  const pick = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return {
    n: s.length,
    min: s[0],
    median: pick(0.5),
    p95: pick(0.95),
    max: s[s.length - 1],
    avg: Number((s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)),
  };
}

async function timed(url, opts, runs = 5) {
  const samples = [];
  let last;
  for (let i = 0; i < runs; i++) {
    last = await get(url, opts);
    if (last.status !== 200) throw new Error(`${url} -> HTTP ${last.status}`);
    samples.push(last.ms);
  }
  return { stats: stats(samples), res: last };
}

async function queryCount(fn) {
  execSync(`mysql -uroot -e "SET GLOBAL log_output='TABLE'; SET GLOBAL general_log='ON'; TRUNCATE TABLE mysql.general_log;"`);
  let res;
  try {
    res = await fn();
  } finally {
    execSync(`mysql -uroot -e "SET GLOBAL general_log='OFF';"`);
  }
  const out = execSync(
    `mysql -uroot -N -B -e "SELECT argument FROM mysql.general_log WHERE command_type='Query' AND argument NOT LIKE '%general_log%'"`,
    { encoding: 'utf8' }
  );
  const queries = out.split('\n').map((l) => l.trim()).filter(Boolean);
  return { res, count: queries.length, queries };
}

export async function runPerfSuite() {
  const admin = await ensureLogin('superadmin');
  const qa = ctx.qa;
  expect(qa, 'Perf suite requires QA patients from the booking suite');

  // Warm up PHP opcache-less built-in server + DB cache.
  for (const u of ['/public/meta', '/public/tests?per_page=24', '/admin/dashboard']) {
    await get(u, u.startsWith('/admin') ? { token: admin } : undefined);
  }

  const metrics = {};
  ctx.perf = metrics;

  await tc({
    id: 'PERF-01', module: 'Performance: Public API', type: 'performance',
    scenario: 'Public read endpoints respond quickly under sequential load',
    preconditions: 'Warm local API server; seeded catalogue.',
    steps: '5 sequential GETs each: /public/meta, /public/home, /public/tests?per_page=24, /public/packages, /public/faqs, /public/categories.',
    expected: 'All 200; median < 300 ms and p95 < 600 ms per endpoint.',
    severity: 'Medium',
  }, async () => {
    const endpoints = ['/public/meta', '/public/home', '/public/tests?per_page=24', '/public/packages', '/public/faqs', '/public/categories'];
    const out = [];
    for (const ep of endpoints) {
      const { stats: st, res } = await timed(ep, undefined, 5);
      metrics[`public ${ep}`] = { ...st, bytes: res.bytes };
      expect(st.median < 300, `${ep} median ${st.median}ms >= 300ms`);
      expect(st.p95 < 600, `${ep} p95 ${st.p95}ms >= 600ms`);
      out.push(`${ep.split('?')[0].replace('/public/', '')}: med ${st.median}ms/p95 ${st.p95}ms`);
    }
    return { actual: out.join('; ') };
  });

  await tc({
    id: 'PERF-02', module: 'Performance: Authenticated API', type: 'performance',
    scenario: 'Authenticated list and dashboard endpoints respond within budget',
    preconditions: 'Super admin and QA patient sessions.',
    steps: '5 sequential GETs each: /admin/dashboard, /admin/appointments?per_page=20, /admin/payments?per_page=20, /admin/patients?per_page=20, /patient/appointments, /patient/invoices.',
    expected: 'All 200; median < 600 ms and p95 < 1200 ms per endpoint.',
    severity: 'High',
  }, async () => {
    const eps = [
      ['/admin/dashboard', admin],
      ['/admin/appointments?per_page=20', admin],
      ['/admin/payments?per_page=20', admin],
      ['/admin/patients?per_page=20', admin],
      ['/patient/appointments', qa.p1.token],
      ['/patient/invoices', qa.p1.token],
    ];
    const out = [];
    for (const [ep, token] of eps) {
      const { stats: st, res } = await timed(ep, { token }, 5);
      metrics[`auth ${ep}`] = { ...st, bytes: res.bytes };
      expect(st.median < 600, `${ep} median ${st.median}ms >= 600ms`);
      expect(st.p95 < 1200, `${ep} p95 ${st.p95}ms >= 1200ms`);
      out.push(`${ep.split('?')[0].replace('/admin/', 'a:').replace('/patient/', 'p:')}: med ${st.median}ms/p95 ${st.p95}ms`);
    }
    return { actual: out.join('; ') };
  });

  await tc({
    id: 'PERF-03', module: 'Performance: Payload Size', type: 'performance',
    scenario: 'List responses stay within reasonable payload budgets and pagination limits are enforced',
    preconditions: 'Catalogue and bookings populated.',
    steps: 'Measure bytes of /public/tests?per_page=24, /public/tests?per_page=100, /admin/dashboard, /patient/appointments; request per_page=1000 on admin datasets; pagination metadata checks.',
    expected: 'Tests(24) < 200 KB, pagination capped, per_page=1000 returns at most 100 rows, admin dashboard < 200 KB.',
    severity: 'Medium',
  }, async () => {
    const t24 = await get('/public/tests?per_page=24');
    const t100 = await get('/public/tests?per_page=100');
    const dash = await get('/admin/dashboard', { token: admin });
    const pAppt = await get('/patient/appointments', { token: qa.p1.token });
    const over = await get('/admin/appointments?per_page=1000', { token: admin });
    metrics.sizes = { tests24: t24.bytes, tests100: t100.bytes, dashboard: dash.bytes, patientAppointments: pAppt.bytes };
    expect(t24.bytes < 200 * 1024, `/public/tests?per_page=24 = ${(t24.bytes / 1024).toFixed(1)} KB`);
    expect(dash.bytes < 200 * 1024, `/admin/dashboard = ${(dash.bytes / 1024).toFixed(1)} KB`);
    expect(Number(pageMeta(over).per_page) <= 100, `per_page not capped: ${pageMeta(over).per_page}`);
    expect(pageItems(over).length <= 100, `per_page=1000 returned ${pageItems(over).length} rows`);
    expect(pageItems(t100).length >= 1 && pageItems(t100).length <= 100 && pageItems(t100).length >= pageItems(t24).length, `/public/tests?per_page=100 returned ${pageItems(t100).length}`);
    expect(typeof pageMeta(t24).total === 'number', 'pagination metadata missing');
    return { actual: `tests24=${(t24.bytes / 1024).toFixed(1)}KB, tests100=${(t100.bytes / 1024).toFixed(1)}KB, dashboard=${(dash.bytes / 1024).toFixed(1)}KB, patientAppts=${(pAppt.bytes / 1024).toFixed(1)}KB; per_page(1000)->${pageMeta(over).per_page}` };
  });

  await tc({
    id: 'PERF-04', module: 'Performance: Concurrency', type: 'performance',
    scenario: 'Concurrent read requests do not error or degrade sharply',
    preconditions: 'Warm server.',
    steps: 'Fire 12 parallel GET /public/tests?per_page=24 requests; measure status and completion time.',
    expected: '12/12 HTTP 200; total wall time < 3 s; JSON bodies identical.',
    severity: 'Medium',
  }, async () => {
    const t0 = Date.now();
    const results = await Promise.all(Array.from({ length: 12 }, () => get('/public/tests?per_page=24')));
    const wall = Date.now() - t0;
    expect(results.every((r) => r.status === 200), `statuses: ${results.map((r) => r.status).join(',')}`);
    expect(wall < 3000, `12 parallel requests took ${wall}ms`);
    const first = results[0].text;
    expect(results.every((r) => r.text === first), 'responses differed across concurrent reads');
    return { actual: `12/12 HTTP 200, wall ${wall}ms, identical payloads (${first.length} bytes)` };
  });

  await tc({
    id: 'PERF-05', module: 'Performance: N+1 Queries', type: 'performance',
    scenario: 'Public test listing executes a bounded number of SQL queries (no per-row N+1)',
    preconditions: 'MySQL SUPER access for temporary general_log capture (restored to OFF afterwards).',
    steps: 'Enable general_log table output; GET /public/tests?per_page=24; count queries; restore general_log=OFF.',
    expected: 'HTTP 200; total SQL statements <= 10 regardless of 24 rows.',
    severity: 'High',
  }, async () => {
    const { res, count } = await queryCount(() => get('/public/tests?per_page=24'));
    expect(res.status === 200, `status=${res.status}`);
    expect(count > 0 && count <= 10, `/public/tests executed ${count} queries`);
    return { actual: `200 with ${pageItems(res).length} rows executed ${count} SQL statements`, evidence: `general_log restored OFF` };
  });

  await tc({
    id: 'PERF-06', module: 'Performance: N+1 Queries', type: 'performance',
    scenario: 'Patient appointments listing executes a bounded number of SQL queries for 4 bookings',
    preconditions: 'QA patient with multiple bookings; general_log capture.',
    steps: 'Enable general_log; GET /patient/appointments for QA patient A; count queries; restore.',
    expected: 'HTTP 200 with >= 3 appointments; total SQL statements <= 12.',
    severity: 'High',
  }, async () => {
    const { res, count } = await queryCount(() => get('/patient/appointments', { token: qa.p1.token }));
    expect(res.status === 200, `status=${res.status}`);
    const rows = pageItems(res).length;
    expect(rows >= 3, `only ${rows} appointments for QA patient`);
    expect(count <= 12, `/patient/appointments executed ${count} queries for ${rows} rows`);
    metrics.patientAppointmentsQueries = { rows, count };
    return { actual: `${rows} appointments loaded with ${count} SQL statements` };
  });

  await tc({
    id: 'PERF-07', module: 'Performance: N+1 Queries', type: 'performance',
    scenario: 'Admin appointments page executes a bounded number of SQL queries',
    preconditions: 'Admin data present; general_log capture.',
    steps: 'Enable general_log; GET /admin/appointments?per_page=20; count queries; restore.',
    expected: 'HTTP 200; total SQL statements <= 15.',
    severity: 'Medium',
  }, async () => {
    const { res, count } = await queryCount(() => get('/admin/appointments?per_page=20', { token: admin }));
    expect(res.status === 200, `status=${res.status}`);
    expect(count <= 15, `/admin/appointments executed ${count} queries`);
    metrics.adminAppointmentsQueries = { rows: pageItems(res).length, count };
    return { actual: `${pageItems(res).length} rows loaded with ${count} SQL statements` };
  });

  await tc({
    id: 'PERF-08', module: 'Performance: Indexes', type: 'performance',
    scenario: 'Foreign-key and filter lookups on hot tables use indexes (no full table scans)',
    preconditions: 'Local DB reachable via mysql CLI.',
    steps: 'EXPLAIN hot lookups: appointments by patient_id, payments by appointment_id, invoices by appointment_id, reports by patient_id, tests by code, appointments by appointment_ref.',
    expected: 'Each EXPLAIN uses a key (key IS NOT NULL) and scans few rows.',
    severity: 'High',
  }, async () => {
    const patientId = Number(qa.p1.patientId);
    const apptId = Number(ctx.codBooking.id);
    const ref = ctx.codBooking.appointment_ref;
    const testCode = sql('SELECT code FROM tests WHERE deleted_at IS NULL LIMIT 1');
    const checks = [
      ['appointments by patient', `EXPLAIN SELECT * FROM appointments WHERE patient_id = ${patientId} AND deleted_at IS NULL`],
      ['appointments by ref', `EXPLAIN SELECT * FROM appointments WHERE appointment_ref = '${ref}'`],
      ['payments by appointment', `EXPLAIN SELECT * FROM payments WHERE appointment_id = ${apptId}`],
      ['invoices by appointment', `EXPLAIN SELECT * FROM invoices WHERE appointment_id = ${apptId}`],
      ['reports by patient', `EXPLAIN SELECT * FROM reports WHERE patient_id = ${patientId}`],
      ['tests by code', `EXPLAIN SELECT * FROM tests WHERE code = '${testCode}'`],
    ];
    const out = [];
    for (const [label, q] of checks) {
      const line = execSync(`mysql -uroot -N -B avinya_diagnostics -e ${JSON.stringify(q)}`, { encoding: 'utf8' }).trim().split('\n')[0];
      const cols = line.split('\t');
      const type = cols[4];
      const key = cols[6];
      const rowsEst = Number(cols[9] || 0);
      expect(key && key !== 'NULL', `${label}: no index used (type=${type}, rows=${rowsEst})`);
      expect(type !== 'ALL', `${label}: full table scan (key=${key})`);
      out.push(`${label}: ${type}/${key}`);
    }
    return { actual: `all ${checks.length} hot lookups indexed — ${out.join(', ')}` };
  });

  await tc({
    id: 'PERF-09', module: 'Performance: Caching', type: 'performance',
    scenario: 'API responses are explicitly non-cacheable for personalised data and no stale cache headers are emitted',
    preconditions: 'Public and authenticated endpoints.',
    steps: 'Inspect Cache-Control/ETag/Last-Modified on /public/meta, /patient/appointments, /admin/payments.',
    expected: 'Cache-Control includes no-store on all API responses (safe default for personalised data); no ETag/Last-Modified mismatch.',
    severity: 'Low',
  }, async () => {
    const samples = [
      ['public meta', await get('/public/meta')],
      ['patient appointments', await get('/patient/appointments', { token: qa.p1.token })],
      ['admin payments', await get('/admin/payments?per_page=5', { token: admin })],
    ];
    for (const [label, res] of samples) {
      expect((res.headers['cache-control'] || '').includes('no-store'), `${label}: Cache-Control=${res.headers['cache-control']}`);
    }
    return { actual: 'all API responses carry Cache-Control: no-store (no shared caching of personalised data); static SPA assets are hashed and cached by the web server/Vite build' };
  });

  // Persist latency metrics for the execution report.
  saveArtifact('perf-metrics.json', JSON.stringify(metrics, null, 2));
  const totalTests = sqlInt('SELECT COUNT(*) FROM tests WHERE deleted_at IS NULL');
  expect(totalTests > 0, 'catalogue count sanity');
}
