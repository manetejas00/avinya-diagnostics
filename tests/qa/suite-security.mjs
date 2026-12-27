// Security-focused QA: injection, XSS handling, authorization, CORS, headers,
// error handling, sensitive data exposure, upload path traversal, rate limits,
// token storage and dependency audit.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  tc, api, get, post, put, del, expect, expectStatus, ctx, sql, sqlJson, sqlInt, escapeSql,
  ensureLogin, ACCOUNTS, RUN_ID, DEMO_PASSWORD, QA_DIR, saveArtifact, findHomeCollectionTest, pageItems, pageMeta,
} from './lib.mjs';
import { dirname, join } from 'node:path';

const PROJECT_ROOT = join(QA_DIR, '..', '..');

function hasLeak(text) {
  return /Stack trace|Fatal error|Uncaught|PDOException|SQLSTATE\[|#0 \/|\/Users\/|\.php\(\d+\)|on line \d+/i.test(String(text || ''));
}

function reportIdFor(appointmentId, token) {
  return get(`/admin/appointments/${appointmentId}`, { token }).then((r) => r.body?.data?.report?.id);
}

export async function runSecuritySuite() {
  const admin = await ensureLogin('superadmin');
  const labadmin = await ensureLogin('labadmin');
  const crm = await ensureLogin('crm');
  const tech = await ensureLogin('technician');
  const collector = await ensureLogin('collector');
  const qa = ctx.qa;
  expect(qa, 'Security suite requires QA patients from the booking suite');

  // ---------------------------------------------------------------------
  // Injection
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-01', module: 'Security: SQL Injection', type: 'security',
    scenario: 'SQL injection payloads in public search/filter/sort/track parameters are treated as data',
    preconditions: 'Public API available; tests table populated.',
    steps: 'GET /public/tests with search/category/sort injection payloads; GET /public/track with injected ref; verify tables intact.',
    expected: 'All responses 200/404 JSON without SQL errors or stack traces; no data dump (injected OR 1=1 returns 0 rows); tests table row count unchanged.',
    severity: 'Critical',
  }, async () => {
    const testsBefore = sqlInt('SELECT COUNT(*) FROM tests');
    const payloads = [
      `/public/tests?search=${encodeURIComponent("' OR '1'='1")}`,
      `/public/tests?search=${encodeURIComponent('" OR 1=1--')}`,
      `/public/tests?category=${encodeURIComponent("' OR 1=1 -- ")}`,
      `/public/tests?sort=${encodeURIComponent('price; DROP TABLE tests;--')}`,
      `/public/tests?category_id=${encodeURIComponent('1 OR 1=1')}&min_price=${encodeURIComponent('0 UNION SELECT 1')}`,
    ];
    const evidence = [];
    for (const path of payloads) {
      const res = await get(path);
      expect(res.status === 200, `${path} status=${res.status}`);
      expect(!hasLeak(res.text), `SQL error leaked for ${path}: ${res.text.slice(0, 200)}`);
      if (path.includes("' OR '1'='1")) expect(pageItems(res).length === 0, `OR-1=1 injection returned ${pageItems(res).length} rows`);
      evidence.push(`${res.status}`);
    }
    const track = await get(`/public/track/${encodeURIComponent("' OR '1'='1")}?mobile=9876543210`);
    expect([400, 404, 422].includes(track.status), `track injection status=${track.status}`);
    expect(!hasLeak(track.text), 'SQL error leaked on track');
    const testsAfter = sqlInt('SELECT COUNT(*) FROM tests');
    expect(testsAfter === testsBefore, `tests table changed: ${testsBefore} -> ${testsAfter}`);
    return { actual: `5 payloads -> ${evidence.join('/')}; track=${track.status}; tests table intact (${testsAfter} rows)` };
  });

  await tc({
    id: 'SEC-02', module: 'Security: SQL Injection', type: 'security',
    scenario: 'SQL injection in login email/password does not bypass authentication or error out',
    preconditions: 'Public API available.',
    steps: 'POST /auth/login with classic SQLi email/password payloads (unique emails to avoid shared rate-limit buckets).',
    expected: '401 (or 422 validation) JSON; no SQL error; no token returned.',
    severity: 'Critical',
  }, async () => {
    const attempts = [
      { email: "qa.sec1@example.test' OR '1'='1", password: 'anything' },
      { email: ACCOUNTS.superadmin, password: "' OR '1'='1" },
      { email: 'qa.sec2@example.test', password: "' OR 1=1 -- " },
    ];
    const out = [];
    for (const body of attempts) {
      const res = await post('/auth/login', body);
      expect([401, 422].includes(res.status), `login injection status=${res.status}`);
      expect(!res.body?.data?.token, 'token returned for injection payload');
      expect(!hasLeak(res.text), 'SQL error leaked in login');
      out.push(res.status);
    }
    return { actual: `injection login attempts -> ${out.join('/')}`, evidence: 'no token, no SQL errors' };
  });

  // ---------------------------------------------------------------------
  // XSS / output encoding
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-03', module: 'Security: XSS', type: 'security',
    scenario: 'Stored script payloads in contact form are returned as inert JSON (application/json + nosniff)',
    preconditions: 'Public contact endpoint available.',
    steps: 'POST /public/contact with <script> and <img onerror> payloads; read back as admin via /admin/contact-messages search.',
    expected: '201; Content-Type application/json + X-Content-Type-Options nosniff; payload stored verbatim and returned JSON-escaped (never as HTML); no header injection.',
    severity: 'High',
  }, async () => {
    const payloadName = `<script>alert('qa-${RUN_ID}')</script>`;
    const payloadMsg = `<img src=x onerror=alert(1)> QA XSS probe ${RUN_ID}`;
    const create = await post('/public/contact', {
      name: payloadName.slice(0, 100),
      email: `qa.${RUN_ID.toLowerCase()}.xss@example.test`,
      subject: `QA XSS ${RUN_ID}`,
      message: payloadMsg,
    });
    expectStatus(create, 201, 'xss contact');
    expect((create.headers['content-type'] || '').includes('application/json'), `contact content-type=${create.headers['content-type']}`);
    expect((create.headers['x-content-type-options'] || '').toLowerCase() === 'nosniff', 'nosniff missing on contact response');
    // The response body is JSON (never text/html), so script tags are inert; the SPA renders them as text via React.
    expect(!(create.headers['content-type'] || '').includes('text/html'), 'contact response served as HTML');
    const id = Number(create.body.data.id);
    ctx.created.contactMessages.push(id);
    const list = await get(`/admin/contact-messages?search=${encodeURIComponent(`QA XSS ${RUN_ID}`)}`, { token: admin });
    expectStatus(list, 200, 'admin contact search');
    expect((list.headers['content-type'] || '').includes('application/json'), 'admin list content-type not JSON');
    expect((list.headers['x-content-type-options'] || '').toLowerCase() === 'nosniff', 'nosniff missing on admin list');
    const row = pageItems(list).find((m) => Number(m.id) === id);
    expect(row, 'xss contact message not found in admin list');
    expect(row.message === payloadMsg, `stored message mutated: ${row.message}`);
    const raw = sqlJson(`SELECT message FROM contact_messages WHERE id=${id}`)[0];
    expect(raw.message === payloadMsg, 'DB value differs from submitted payload');
    return { actual: `stored verbatim in DB; API responses JSON+n osniff; payload never emitted as text/html`, evidence: `message id=${id}` };
  });

  // ---------------------------------------------------------------------
  // Auth token handling / authorization
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-04', module: 'Security: Authentication', type: 'security',
    scenario: 'Malformed, tampered and logged-out bearer tokens are rejected with 401',
    preconditions: 'Seeded patient account available.',
    steps: 'Call /auth/me with no token, non-hex token, 63/65-char tokens, zero-hex token, SQLi token, tampered patient token, and a token after logout.',
    expected: 'All return 401 with generic JSON message; no user data returned.',
    severity: 'Critical',
  }, async () => {
    const cases = [
      ['missing', undefined],
      ['garbage', 'not-a-token'],
      ['63-hex', 'a'.repeat(63)],
      ['65-hex', 'a'.repeat(65)],
      ['zero-hex', '0'.repeat(64)],
      ['sqli', "' OR 1=1 -- "],
    ];
    const results = [];
    for (const [label, token] of cases) {
      const res = await get('/auth/me', { token });
      expect(res.status === 401, `${label} token -> ${res.status}`);
      expect(!res.body?.data, `${label} token returned data`);
      results.push(`${label}=401`);
    }
    const l = await post('/auth/login', { email: ACCOUNTS.patient, password: DEMO_PASSWORD });
    expectStatus(l, 200, 'patient login');
    const token = l.body.data.token;
    const tampered = (token[0] === 'a' ? 'b' : 'a') + token.slice(1);
    const tRes = await get('/auth/me', { token: tampered });
    expect(tRes.status === 401, `tampered token -> ${tRes.status}`);
    const noBearer = await get('/auth/me', { headers: { Authorization: token } });
    expect(noBearer.status === 401, `token without Bearer prefix -> ${noBearer.status}`);
    const lo = await post('/auth/logout', {}, { token });
    expectStatus(lo, 200, 'logout');
    const after = await get('/auth/me', { token });
    expect(after.status === 401, `logged-out token -> ${after.status}`);
    results.push('tampered=401', 'noBearer=401', 'loggedOut=401');
    return { actual: `all invalid/tampered/revoked tokens rejected: ${results.join(', ')}` };
  });

  await tc({
    id: 'SEC-05', module: 'Security: Authorization', type: 'security',
    scenario: 'Patient token cannot access any admin endpoint or mutate admin resources',
    preconditions: 'QA patient A token available; admin appointment exists.',
    steps: 'Call admin GET endpoints, PUT/DELETE and action endpoints with a patient token.',
    expected: 'Every admin endpoint returns 403 (permission denied) — never 200/201/204; no data returned.',
    severity: 'Critical',
  }, async () => {
    const pTok = qa.p1.token;
    const apptId = ctx.adminAppt.id;
    const reportId = await reportIdFor(apptId, admin);
    const endpoints = [
      ['GET', '/admin/dashboard'],
      ['GET', '/admin/appointments'],
      ['GET', `/admin/appointments/${apptId}`],
      ['POST', `/admin/appointments/${apptId}/cancel`],
      ['GET', '/admin/patients'],
      ['GET', `/admin/patients/${qa.p1.patientId}`],
      ['GET', '/admin/users'],
      ['GET', '/admin/roles'],
      ['GET', '/admin/payments'],
      ['GET', '/admin/invoices'],
      ['GET', '/admin/reports'],
      ['GET', `/admin/reports/${reportId}/download`],
      ['GET', '/admin/samples'],
      ['GET', '/admin/settings'],
      ['PUT', '/admin/settings'],
      ['GET', '/admin/audit-logs'],
      ['GET', '/admin/crm/leads'],
      ['POST', '/admin/crm/leads'],
      ['GET', '/admin/contact-messages'],
      ['GET', '/admin/tests'],
      ['GET', '/admin/packages'],
      ['GET', '/admin/categories'],
      ['GET', '/admin/time-slots'],
      ['GET', '/admin/faqs'],
      ['GET', '/admin/blocked-dates'],
      ['GET', '/admin/appointments/export'],
      ['GET', '/admin/tests/import/template?format=csv'],
    ];
    const failures = [];
    for (const [method, path] of endpoints) {
      const res = await api(method, path, { token: pTok, body: method === 'GET' ? undefined : {} });
      if (res.status !== 403) failures.push(`${method} ${path} -> ${res.status}`);
      expect(res.status !== 200 && res.status !== 201, `${method} ${path} returned ${res.status}`);
    }
    expect(failures.length === 0, `non-403 responses: ${failures.join('; ')}`);
    return { actual: `all ${endpoints.length} admin endpoints returned 403 for patient token` };
  });

  await tc({
    id: 'SEC-06', module: 'Security: Authorization', type: 'security',
    scenario: 'Role-scoped staff tokens are denied resources outside their permissions (collector, CRM, technician)',
    preconditions: 'Seeded staff accounts; admin appointment/sample exist.',
    steps: 'Collector: patients, payments, reports upload, users, settings, CRM leads. CRM: users, settings, audit logs, samples, report upload. Technician: payments, invoices, patients, users, settings, CRM, reports upload? (technician has reports.manage, so test publish gate & users).',
    expected: 'Each forbidden call returns 403 and exposes no data.',
    severity: 'Critical',
  }, async () => {
    const apptId = ctx.adminAppt.id;
    const reportId = await reportIdFor(apptId, admin);
    const sampleId = Number(ctx.adminAppt.sample_collection.id);
    const checks = [
      ['collector', collector, 'GET', '/admin/patients', 403],
      ['collector', collector, 'GET', '/admin/payments', 403],
      ['collector', collector, 'GET', '/admin/invoices', 403],
      ['collector', collector, 'GET', '/admin/users', 403],
      ['collector', collector, 'GET', '/admin/settings', 403],
      ['collector', collector, 'GET', '/admin/crm/leads', 403],
      ['collector', collector, 'GET', '/admin/audit-logs', 403],
      ['collector', collector, 'POST', `/admin/reports/${reportId}/upload`, 403],
      ['collector', collector, 'GET', '/admin/reports', 403],
      ['collector', collector, 'POST', `/admin/appointments/${apptId}/cancel`, 403],
      ['collector', collector, 'POST', `/admin/samples/${sampleId}/assign`, 403],
      ['crm', crm, 'GET', '/admin/users', 403],
      ['crm', crm, 'PUT', '/admin/settings', 403],
      ['crm', crm, 'GET', '/admin/audit-logs', 403],
      ['crm', crm, 'GET', '/admin/samples', 403],
      ['crm', crm, 'POST', `/admin/reports/${reportId}/verify`, 403],
      ['crm', crm, 'POST', '/admin/users', 403],
      ['crm', crm, 'PUT', '/admin/categories/1', 403],
      ['tech', tech, 'GET', '/admin/payments', 403],
      ['tech', tech, 'GET', '/admin/invoices', 403],
      ['tech', tech, 'GET', '/admin/patients', 403],
      ['tech', tech, 'GET', '/admin/users', 403],
      ['tech', tech, 'GET', '/admin/settings', 403],
      ['tech', tech, 'GET', '/admin/crm/leads', 403],
      ['tech', tech, 'POST', `/admin/reports/${reportId}/publish`, 403],
      ['tech', tech, 'POST', '/admin/users', 403],
      ['tech', tech, 'POST', '/admin/tests', 403],
    ];
    const bad = [];
    for (const [role, token, method, path, expected] of checks) {
      const res = await api(method, path, { token, body: method === 'GET' ? undefined : {} });
      if (res.status !== expected) bad.push(`${role} ${method} ${path} -> ${res.status} (expected ${expected})`);
    }
    expect(bad.length === 0, `RBAC violations: ${bad.slice(0, 5).join('; ')} (${bad.length} total)`);
    return { actual: `${checks.length} role-scoped denials matched expected status (collector/crm/technician)` };
  });

  await tc({
    id: 'SEC-07', module: 'Security: Authorization', type: 'security',
    scenario: 'Unguessable-object access without permission fails closed even for existing resource IDs',
    preconditions: 'QA patient A booking/payment/invoice/report exist; technician and CRM tokens available.',
    steps: 'Technician reads another appointment by ID? (appointments.view allowed) — instead collector reads unassigned appointment/report/payment; CRM updates a patient? allowed; test collector GET /admin/appointments/{unassigned}, /admin/patients/{id}, /admin/payments/{id} update, /admin/invoices/{id}, /admin/reports/{id}/download.',
    expected: 'All non-owned / non-permitted object reads and writes return 403/404 with no object data.',
    severity: 'High',
  }, async () => {
    const unassignedAppt = ctx.onlineBooking.id;
    const reportId = await reportIdFor(ctx.adminAppt.id, admin);
    const invoiceId = ctx.onlineBooking.invoice.id;
    const paymentId = ctx.onlineBooking.payments[0].id;
    const list = [
      ['GET', `/admin/appointments/${unassignedAppt}`, collector, 403],
      ['GET', `/admin/patients/${qa.p1.patientId}`, collector, 403],
      ['GET', `/admin/invoices/${invoiceId}`, collector, 403],
      ['PUT', `/admin/payments/${paymentId}`, collector, 403],
      ['PUT', `/admin/appointments/${unassignedAppt}`, collector, 403],
      ['GET', `/admin/reports/${reportId}/download`, collector, 403],
      ['GET', `/admin/reports/${reportId}`, collector, 403],
      ['GET', `/admin/patients/${qa.p1.patientId}`, crm, 200], // CRM has patients.view (sanity control)
    ];
    const out = [];
    for (const [method, path, token, expected] of list) {
      const res = await api(method, path, { token, body: method === 'GET' ? undefined : { status: 'paid' } });
      expect(res.status === expected, `${method} ${path} -> ${res.status} (expected ${expected})`);
      if (expected === 403) expect(!res.body?.data, `data leaked on 403 for ${path}`);
      out.push(`${method} ${path.split('/')[2]}=${res.status}`);
    }
    return { actual: `${list.length} object-level checks: ${out.join(', ')}` };
  });

  // ---------------------------------------------------------------------
  // CSRF / CORS / cookies
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-08', module: 'Security: CSRF', type: 'security',
    scenario: 'Token-based API uses no session cookies and ignores cookie-only authentication',
    preconditions: 'Seeded patient account.',
    steps: 'Login and inspect Set-Cookie; call /auth/me and a state-changing endpoint with only a Cookie header; call /patient/notifications/read-all without Authorization.',
    expected: 'No Set-Cookie on login; cookie-only requests return 401; state change without token 401.',
    severity: 'High',
  }, async () => {
    const l = await post('/auth/login', { email: ACCOUNTS.patient, password: DEMO_PASSWORD });
    expectStatus(l, 200, 'login');
    expect(!l.headers['set-cookie'], `Set-Cookie present: ${l.headers['set-cookie']}`);
    const cookieOnly = await get('/auth/me', { headers: { Cookie: `token=${l.body.data.token}; PHPSESSID=qa` } });
    expect(cookieOnly.status === 401, `cookie-only /auth/me -> ${cookieOnly.status}`);
    const cookieWrite = await post('/patient/notifications/read-all', {}, { headers: { Cookie: `token=${l.body.data.token}; PHPSESSID=qa` } });
    expect(cookieWrite.status === 401, `cookie-only state change -> ${cookieWrite.status}`);
    await post('/auth/logout', {}, { token: l.body.data.token });
    return { actual: 'no Set-Cookie issued; cookie-only read=401 and write=401 (bearer header required)' };
  });

  await tc({
    id: 'SEC-09', module: 'Security: CORS', type: 'security',
    scenario: 'CORS allows only configured origins and reflects them on preflight',
    preconditions: 'Configured origins: http://localhost:5173, http://127.0.0.1:5173.',
    steps: 'GET /public/meta with Origin https://evil.example; GET with Origin http://localhost:5173; OPTIONS preflight from allowed origin; OPTIONS from evil origin.',
    expected: 'Evil origin: no Access-Control-Allow-Origin; allowed origin: ACAO matches + Vary: Origin; preflight allowed: 204 with allow headers/methods; preflight evil: 204 without ACAO.',
    severity: 'High',
  }, async () => {
    const evil = await get('/public/meta', { headers: { Origin: 'https://evil.example' } });
    expect(!evil.headers['access-control-allow-origin'], `evil origin reflected: ${evil.headers['access-control-allow-origin']}`);
    const good = await get('/public/meta', { headers: { Origin: 'http://localhost:5173' } });
    expect(good.headers['access-control-allow-origin'] === 'http://localhost:5173', `allowed origin ACAO=${good.headers['access-control-allow-origin']}`);
    expect((good.headers['vary'] || '').includes('Origin'), 'Vary: Origin missing');
    const pre = await api('OPTIONS', '/patient/profile', { headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'PUT' } });
    expect(pre.status === 204, `preflight status=${pre.status}`);
    expect((pre.headers['access-control-allow-headers'] || '').toLowerCase().includes('authorization'), 'allow-headers missing Authorization');
    expect((pre.headers['access-control-allow-methods'] || '').includes('PUT'), 'allow-methods missing PUT');
    const preEvil = await api('OPTIONS', '/patient/profile', { headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'PUT' } });
    expect(!preEvil.headers['access-control-allow-origin'], 'evil preflight reflected ACAO');
    return { actual: `evil=no ACAO; allowed=${good.headers['access-control-allow-origin']} + Vary; preflight=204 with Authorization/PUT; evil preflight no ACAO` };
  });

  // ---------------------------------------------------------------------
  // Headers / error handling / data exposure
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-10', module: 'Security: Headers', type: 'security',
    scenario: 'API responses set anti-sniffing and no-store headers and do not disclose the PHP version',
    preconditions: 'Public and authenticated endpoints available.',
    steps: 'Inspect headers on /public/meta, /auth/login, /admin/dashboard, 401, 404 and 405 responses.',
    expected: 'X-Content-Type-Options: nosniff and Cache-Control: no-store on all; no X-Powered-By; JSON content type.',
    severity: 'Medium',
  }, async () => {
    const samples = [
      ['public', await get('/public/meta')],
      ['404', await get('/public/does-not-exist')],
      ['405', await del('/public/meta')],
      ['401', await get('/admin/dashboard')],
      ['authed', await get('/admin/dashboard', { token: admin })],
      ['login', await post('/auth/login', { email: ACCOUNTS.patient, password: DEMO_PASSWORD })],
    ];
    const issues = [];
    for (const [label, res] of samples) {
      if ((res.headers['x-content-type-options'] || '').toLowerCase() !== 'nosniff') issues.push(`${label}: nosniff missing`);
      if (!(res.headers['cache-control'] || '').includes('no-store')) issues.push(`${label}: cache-control=${res.headers['cache-control']}`);
      if (res.headers['x-powered-by']) issues.push(`${label}: X-Powered-By=${res.headers['x-powered-by']}`);
      if (!(res.headers['content-type'] || '').includes('application/json')) issues.push(`${label}: content-type=${res.headers['content-type']}`);
    }
    expect(issues.length === 0, issues.join('; '));
    await post('/auth/logout', {}, { token: samples[5][1].body?.data?.token });
    return { actual: `${samples.length} response types: nosniff + no-store + JSON; X-Powered-By removed` };
  });

  await tc({
    id: 'SEC-11', module: 'Security: Error Handling', type: 'security',
    scenario: 'Malformed input and unknown routes return safe JSON errors without stack traces or file paths',
    preconditions: 'APP_ENV=development locally (debug mode) — error paths must still not leak internals.',
    steps: 'POST invalid JSON body; GET unknown route; wrong method; GET test with non-numeric id; oversized? skip.',
    expected: '400/404/405/422 JSON error envelopes; no stack trace, file path, SQLSTATE or PHP error text.',
    severity: 'Medium',
  }, async () => {
    const badJson = await api('POST', '/auth/login', { headers: { 'Content-Type': 'application/json' }, body: '{"email": ' });
    expect(badJson.status === 400, `malformed JSON status=${badJson.status}`);
    const unknown = await get('/does-not-exist');
    expectStatus(unknown, 404, 'unknown route');
    const method = await del('/public/meta');
    expectStatus(method, 405, 'method not allowed');
    const weirdId = await get('/public/tests/not-a-number');
    expect([404, 422].includes(weirdId.status), `weird id status=${weirdId.status}`);
    const all = [badJson, unknown, method, weirdId];
    for (const res of all) {
      expect(!hasLeak(res.text), `internal leak: ${res.text.slice(0, 200)}`);
      expect(res.body && res.body.success === false && typeof res.body.message === 'string', `unexpected envelope: ${res.text.slice(0, 120)}`);
    }
    return { actual: `bad JSON=400 "${badJson.body.message}", unknown=404, wrong method=405, weird id=${weirdId.status}; no stack traces/paths` };
  });

  await tc({
    id: 'SEC-12', module: 'Security: Enumeration', type: 'security',
    scenario: 'Login errors do not reveal whether an email is registered',
    preconditions: 'Seeded account exists.',
    steps: 'Login with unknown email and wrong password for existing email.',
    expected: 'Both return 401 with the same generic message ("Invalid email or password.").',
    severity: 'Medium',
  }, async () => {
    const rnd = Math.random().toString(36).slice(2, 8);
    const unknown = await post('/auth/login', { email: `qa.nouser.${rnd}@example.test`, password: 'WrongPass@123' });
    const wrong = await post('/auth/login', { email: ACCOUNTS.patient, password: 'WrongPass@123' });
    expectStatus(unknown, 401, 'unknown email');
    expectStatus(wrong, 401, 'wrong password');
    expect(unknown.body.message === wrong.body.message, `messages differ: "${unknown.body.message}" vs "${wrong.body.message}"`);
    expect(unknown.body?.errors === wrong.body?.errors || JSON.stringify(unknown.body?.errors) === JSON.stringify(wrong.body?.errors), 'error fields differ between unknown email and wrong password');
    return { actual: `both 401 "${wrong.body.message}"` };
  });

  await tc({
    id: 'SEC-13', module: 'Security: Data Exposure', type: 'security',
    scenario: 'API responses and audit metadata never expose password hashes or raw auth tokens',
    preconditions: 'QA patient registered; admin appointment/payment/audit entries exist.',
    steps: 'Scan login/me/patient profile/admin users/patients/appointments/audit-log responses for password/token fields; check DB stores hashed passwords and hashed tokens.',
    expected: 'No password/hash/token-hash fields in responses; DB passwords use bcrypt/argon2 ($2y$/$argon2); raw bearer token is not stored in auth_tokens; audit logs contain no password or token values.',
    severity: 'Critical',
  }, async () => {
    const l = await post('/auth/login', { email: qa.p1.email, password: qa.p1.password });
    expectStatus(l, 200, 'qa login');
    const token = l.body.data.token;
    const me = await get('/auth/me', { token });
    const users = await get('/admin/users?per_page=50', { token: admin });
    const patients = await get('/admin/patients?per_page=50', { token: admin });
    const appts = await get(`/admin/appointments/${ctx.adminAppt.id}`, { token: admin });
    const logs = await get('/admin/audit-logs?per_page=50', { token: admin });
    const profile = await get('/patient/profile', { token });
    const payloads = [me, users, patients, appts, logs, profile];
    for (const res of [l, ...payloads]) {
      expect(!/"password_hash"|"password"\s*:|"token_hash"|\$2y\$/i.test(res.text), `sensitive field/hash leaked in response: ${res.text.slice(0, 160)}`);
    }
    // The login response necessarily returns the newly issued token once; no other endpoint may echo it.
    expect(l.body?.data?.token === token, 'login did not return issued token');
    for (const res of payloads) {
      expect(!res.text.includes(token), 'raw bearer token echoed in a response');
    }
    const hash = sqlJson(`SELECT password_hash FROM users WHERE id=${Number(qa.p1.userId)}`)[0].password_hash;
    expect(/^\$(2[aby]|argon2(id|i|d))\$/.test(hash), `password not hashed with bcrypt/argon2: ${String(hash).slice(0, 10)}`);
    expect(hash !== qa.p1.password, 'password stored in plaintext');
    const rawTokenRows = sqlInt(`SELECT COUNT(*) FROM auth_tokens WHERE token_hash=${escapeSql(token)}`);
    expect(rawTokenRows === 0, 'raw bearer token stored in auth_tokens.token_hash');
    expect(sqlInt(`SELECT COUNT(*) FROM auth_tokens WHERE user_id=${Number(qa.p1.userId)}`) >= 1, 'no auth token row for QA patient');
    const tokenRows = sqlJson(`SELECT token_hash FROM auth_tokens WHERE user_id=${Number(qa.p1.userId)} ORDER BY id DESC LIMIT 1`);
    expect(tokenRows[0] && /^[a-f0-9]{64}$/.test(tokenRows[0].token_hash), `token_hash not a 64-hex digest: ${String(tokenRows[0]?.token_hash).slice(0, 12)}…`);
    expect(tokenRows[0].token_hash !== token, 'token_hash equals raw token');
    const logsText = logs.text;
    expect(!/QaTest@12345|QaStaff@12345/.test(logsText), 'password value present in audit logs');
    expect(!new RegExp(token.slice(0, 16)).test(logsText), 'token fragment present in audit logs');
    await post('/auth/logout', {}, { token });
    return { actual: `7 responses clean; password_hash=${hash.slice(0, 7)}…; raw token not in DB; audit logs free of secrets` };
  });

  // ---------------------------------------------------------------------
  // File upload path traversal
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-14', module: 'Security: Upload', type: 'security',
    scenario: 'Report upload neutralises path-traversal filenames and stores files only under private storage',
    preconditions: 'Online booking report record in pending state.',
    steps: 'Upload valid PDF named "../../../../tmp/avinya-qt-<run>.pdf" to /admin/reports/{id}/upload.',
    expected: '200; stored file_name is generated report_<32hex>.pdf (no traversal), file exists under backend/storage/reports, no file written to /tmp, original_name is basename only.',
    severity: 'Critical',
  }, async () => {
    const reportId = await reportIdFor(ctx.onlineBooking.id, admin);
    expect(reportId > 0, 'online booking report missing');
    const traversal = `../../../../tmp/avinya-qt-${RUN_ID}.pdf`;
    const evilPath = `/tmp/avinya-qt-${RUN_ID}.pdf`;
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'binary');
    const form = new FormData();
    form.append('file', new Blob([pdf], { type: 'application/pdf' }), traversal);
    const res = await api('POST', `/admin/reports/${reportId}/upload`, { body: form, token: admin });
    expectStatus(res, 200, 'traversal upload');
    const file = res.body.data.files[0];
    expect(/^report_[a-f0-9]{32}\.pdf$/.test(file.file_name), `stored name unsafe: ${file.file_name}`);
    expect(!file.file_name.includes('..') && !file.file_name.includes('/'), 'path characters in stored name');
    expect(!existsSync(evilPath), `file escaped storage to ${evilPath}`);
    const storedPath = join(PROJECT_ROOT, 'backend', 'storage', 'reports', file.file_name);
    expect(existsSync(storedPath), `stored file not found at ${storedPath}`);
    expect(!String(file.original_name).includes('..') && !String(file.original_name).includes('/'), `original_name not basename: ${file.original_name}`);
    ctx.reportFiles.push({ reportId, fileName: file.file_name, path: storedPath });
    ctx.onlineReportId = reportId;
    return { actual: `200; stored as ${file.file_name}; original_name="${file.original_name}"; /tmp escape absent; file exists in private storage` };
  });

  // ---------------------------------------------------------------------
  // Rate limiting
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-15', module: 'Security: Rate Limiting', type: 'security',
    scenario: 'Per-account login rate limit blocks brute force with 429 + Retry-After without locking other accounts',
    preconditions: 'Fresh rate-limit bucket for a unique fake email.',
    steps: 'Send 5 failed logins for a unique fake email; send a 6th; then login a seeded account normally.',
    expected: 'First 5 -> 401; 6th -> 429 with Retry-After header and JSON message; seeded account login still 200.',
    severity: 'High',
  }, async () => {
    const email = `qa.rl.${Math.random().toString(36).slice(2, 9)}@example.test`;
    const statuses = [];
    for (let i = 0; i < 5; i++) {
      const r = await post('/auth/login', { email, password: 'WrongPass@123' });
      statuses.push(r.status);
    }
    const sixth = await post('/auth/login', { email, password: 'WrongPass@123' });
    const good = await post('/auth/login', { email: ACCOUNTS.labadmin, password: DEMO_PASSWORD });
    expect(statuses.every((s) => s === 401), `pre-limit statuses: ${statuses.join(',')}`);
    expect(sixth.status === 429, `6th attempt status=${sixth.status}`);
    expect(sixth.headers['retry-after'] && Number(sixth.headers['retry-after']) > 0, `Retry-After=${sixth.headers['retry-after']}`);
    expect(/too many|try again/i.test(sixth.body?.message || ''), `429 message=${sixth.body?.message}`);
    expectStatus(good, 200, 'other account unaffected');
    await post('/auth/logout', {}, { token: good.body.data.token });
    return { actual: `5x401 then 429 (Retry-After=${sixth.headers['retry-after']}s, "${sixth.body.message}"); labadmin login still 200` };
  });

  // ---------------------------------------------------------------------
  // Direct file access via web server
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-16', module: 'Security: Web Server', type: 'security',
    scenario: 'Development server blocks direct access to logs, storage, config, SQL and dotfiles',
    preconditions: 'Local API server running with backend as docroot.',
    steps: 'Probe /logs/app.log, /storage/reports/<uploaded>, /config/config.php, /database/, /.htaccess, /.env, /api/../.env, /scripts/.',
    expected: 'Every probe returns 404 JSON — never file contents.',
    severity: 'Critical',
  }, async () => {
    const stored = ctx.reportFiles[ctx.reportFiles.length - 1];
    const root = ctx.reportFiles[0];
    const probes = [
      '/logs/app.log', '/storage/reports/', `/storage/reports/${root?.fileName || 'x.pdf'}`, '/config/config.php',
      '/database/', '/.htaccess', '/.env', '/api/../.env', '/scripts/', '/helpers/', '/services/PaymentService.php',
    ];
    const bad = [];
    for (const p of probes) {
      const res = await fetch(`http://127.0.0.1:8000${p}`);
      const text = await res.text();
      if (res.status !== 404) bad.push(`${p} -> ${res.status}`);
      if (/DB_PASSWORD|APP_KEY|<\?php|SELECT |\[config\]/i.test(text)) bad.push(`${p} leaked content`);
    }
    expect(bad.length === 0, `direct file access: ${bad.join('; ')}`);
    return { actual: `${probes.length} probes -> all 404 JSON; no source/config/log content exposed`, evidence: stored ? `uploaded report ${stored.fileName} not web-reachable` : '' };
  });

  // ---------------------------------------------------------------------
  // Dependency audit
  // ---------------------------------------------------------------------
  await tc({
    id: 'SEC-17', module: 'Security: Dependencies', type: 'security',
    scenario: 'Dependency vulnerability audit on production and full dependency trees',
    preconditions: 'package-lock.json present; npm available.',
    steps: 'Run npm audit --omit=dev --json and npm audit --json; record severity counts.',
    expected: 'Audit executes; 0 critical and 0 high vulnerabilities in production dependencies (dev-only findings are tracked separately).',
    severity: 'High',
  }, async () => {
    const runAudit = (args) => {
      try {
        const out = execSync(`npm audit ${args} --json`, { cwd: PROJECT_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
        return JSON.parse(out);
      } catch (e) {
        // npm audit exits non-zero when vulnerabilities exist; stdout still holds JSON.
        return JSON.parse(e.stdout.toString());
      }
    };
    const prod = runAudit('--omit=dev');
    const all = runAudit('');
    const summarize = (j) => ({ ...j.metadata.vulnerabilities, details: Object.fromEntries(Object.entries(j.vulnerabilities || {}).map(([k, v]) => [k, { severity: v.severity, range: v.range, fix: v.fixAvailable === true }])) });
    const p = summarize(prod);
    const a = summarize(all);
    const summary = { prod: p, all: a };
    saveArtifact('npm-audit-summary.json', JSON.stringify(summary, null, 2));
    ctx.auditSummary = summary;
    expect(p.critical === 0, `production critical vulnerabilities: ${p.critical}`);
    expect(p.high === 0, `production high vulnerabilities: ${Object.entries(p.details).filter(([, v]) => v.severity === 'high').map(([k]) => k).join(', ')} (fix requires breaking major upgrade)`);
    return { actual: `prod: ${p.critical}C/${p.high}H/${p.moderate}M/${p.low}L; all: ${a.critical}C/${a.high}H/${a.moderate}M/${a.low}L` };
  });

  // Keep `labadmin`/`crm` tokens warm for later suites.
  expect(Boolean(labadmin && crm), 'tokens missing');
}
