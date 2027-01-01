// Shared helpers for the Avinya Diagnostics QA test scripts.
// Dependency-free Node 20 (built-in fetch + child_process for local DB verification).
// Local/QA use only — never run against production data you do not own.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const QA_DIR = __dirname;
export const ARTIFACTS_DIR = join(__dirname, 'artifacts');
export const RESULTS_DIR = join(__dirname, 'results');

export const BASE = (process.env.QA_API_BASE || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
export const WEB_BASE = (process.env.QA_WEB_BASE || 'http://localhost:5173').replace(/\/$/, '');
export const DB_NAME = process.env.QA_DB_NAME || 'avinya_diagnostics';
export const DEMO_PASSWORD = process.env.QA_DEMO_PASSWORD || 'Demo@1234';
export const RUN_ID = process.env.QA_RUN_ID || `QA${Date.now().toString(36).toUpperCase()}`;
export const QA_EMAIL_DOMAIN = 'example.test';

export const ACCOUNTS = {
  superadmin: 'superadmin@demo.avinya.test',
  labadmin: 'labadmin@demo.avinya.test',
  crm: 'reception1@demo.avinya.test',
  technician: 'tech1@demo.avinya.test',
  collector: 'collector1@demo.avinya.test',
  patient: 'patient1@demo.avinya.test',
};

// ---------------------------------------------------------------------------
// Test registry
// ---------------------------------------------------------------------------
export const RUN = {
  id: RUN_ID,
  startedAt: new Date().toISOString(),
  finishedAt: null,
  cases: [],
};

class BlockedSignal extends Error {}

/** Mark a test case as BLOCKED (e.g. requires an external service that does not exist). */
export function blocked(reason) {
  const err = new Error(reason);
  err.blocked = true;
  return err;
}

/**
 * Register and execute one test case.
 * meta: {id, module, type, scenario, preconditions, steps, expected, severity?, evidence?}
 * fn may return {actual, evidence} or undefined (defaults to expected).
 */
export async function tc(meta, fn) {
  const t0 = Date.now();
  try {
    const out = (await fn()) || {};
    RUN.cases.push({
      ...meta,
      status: out.status || 'PASS',
      actual: out.actual || 'Matched expected result.',
      evidence: out.evidence || meta.evidence || '',
      bug: out.bug || '',
      durationMs: Date.now() - t0,
    });
    process.stdout.write(`  PASS  ${meta.id}  ${meta.scenario}\n`);
  } catch (err) {
    const isBlocked = err && (err.blocked || err instanceof BlockedSignal);
    const status = isBlocked ? 'BLOCKED' : 'FAIL';
    RUN.cases.push({
      ...meta,
      status,
      actual: err && err.message ? err.message : String(err),
      evidence: (err && err.evidence) || meta.evidence || '',
      bug: isBlocked ? '' : (err && err.bug) || meta.bug || '',
      durationMs: Date.now() - t0,
    });
    process.stdout.write(`  ${status} ${meta.id}  ${meta.scenario}${status === 'FAIL' ? `\n         -> ${err.message}` : ''}\n`);
  }
}

// ---------------------------------------------------------------------------
// Assertions
// ---------------------------------------------------------------------------
export function expect(cond, message, evidence = '') {
  if (!cond) {
    const err = new Error(message);
    if (evidence) err.evidence = evidence;
    throw err;
  }
}

export function expectEqual(actual, expected, label) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function expectStatus(res, codes, label = 'request') {
  const list = Array.isArray(codes) ? codes : [codes];
  if (!list.includes(res.status)) {
    throw new Error(`${label}: expected HTTP ${list.join('/')}, got ${res.status} — ${truncate(JSON.stringify(res.body ?? res.text ?? ''), 400)}`);
  }
}

export function truncate(s, n = 300) {
  s = String(s ?? '');
  return s.length > n ? s.slice(0, n) + '…' : s;
}

// ---------------------------------------------------------------------------
// HTTP client
// ---------------------------------------------------------------------------
export async function api(method, path, { body, token, headers = {}, raw = false } = {}) {
  const url = path.startsWith('http') ? path : `${BASE}${path.startsWith('/') ? path : '/' + path}`;
  const h = { Accept: 'application/json', ...headers };
  if (body !== undefined && !(body instanceof FormData)) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const t0 = Date.now();
  const res = await fetch(url, {
    method,
    headers: h,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const ms = Date.now() - t0;
  const buf = Buffer.from(await res.arrayBuffer());
  let parsed = null;
  const ctype = res.headers.get('content-type') || '';
  if (ctype.includes('json') && buf.length) {
    try { parsed = JSON.parse(buf.toString('utf8')); } catch { parsed = null; }
  }
  const text = buf.toString('utf8');
  return {
    status: res.status,
    ok: res.ok,
    headers: Object.fromEntries(res.headers.entries()),
    body: parsed,
    text,
    buffer: buf,
    bytes: buf.length,
    ms,
  };
}

export const get = (path, opts) => api('GET', path, opts);
export const post = (path, body, opts = {}) => api('POST', path, { ...opts, body });
export const put = (path, body, opts = {}) => api('PUT', path, { ...opts, body });
export const patch = (path, body, opts = {}) => api('PATCH', path, { ...opts, body });
export const del = (path, opts) => api('DELETE', path, opts);

export async function login(email, password = DEMO_PASSWORD) {
  const res = await post('/auth/login', { email, password });
  if (res.status !== 200 || !res.body?.data?.token) {
    throw new Error(`Login failed for ${email}: HTTP ${res.status} ${truncate(JSON.stringify(res.body), 200)}`);
  }
  return { token: res.body.data.token, user: res.body.data.user, expiresAt: res.body.data.token_expires_at };
}

// ---------------------------------------------------------------------------
// Dates (Asia/Kolkata) & booking helpers
// ---------------------------------------------------------------------------
export function istDate(offsetDays = 0) {
  const now = new Date(Date.now() + 5.5 * 3600 * 1000 + offsetDays * 86400 * 1000);
  return now.toISOString().slice(0, 10);
}

export function istNowSql() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

/** Shared mutable context for suites that run in the same process. */
export const ctx = {
  tokens: {},
  users: {},
  qaPatients: [],
  created: {
    users: [], categories: [], tests: [], packages: [], slots: [], faqs: [], leads: [], activities: [],
    contactMessages: [], blockedDates: [], appointments: [], payments: [], files: [],
  },
  usedSlots: new Set(), // `${patientId}:${date}:${slotId}`
  reportFiles: [],
};

export async function ensureLogin(key, email = ACCOUNTS[key], password = DEMO_PASSWORD) {
  if (!ctx.tokens[key]) {
    const l = await login(email, password);
    ctx.tokens[key] = l.token;
    ctx.users[key] = l.user;
  }
  return ctx.tokens[key];
}

/** Find a bookable slot (remaining > 0) for the given date offset from today (IST). */
export async function findBookableSlot(offsetDays = 3) {
  for (let d = offsetDays; d <= offsetDays + 7; d++) {
    const date = istDate(d);
    const res = await get(`/public/time-slots?date=${date}`);
    if (res.status !== 200) continue;
    const slots = res.body?.data?.slots || [];
    const open = slots.find((s) => Number(s.remaining) > 0);
    if (open) return { date, slotId: Number(open.id), slot: open, otherSlots: slots };
  }
  throw new Error('No bookable slot found within the next 10 days');
}

export function addressPayload(overrides = {}) {
  return {
    contact_name: 'QA Test Patient',
    contact_mobile: '9876543210',
    address_flat: 'Flat 101, QA Residency',
    address_building: 'QA Tower',
    address_street: 'QA Main Road',
    address_area: 'Kothrud',
    address_city: 'Pune',
    address_state: 'Maharashtra',
    address_pincode: '411038',
    ...overrides,
  };
}

export function bookingPayload({ date, slotId, method = 'pay_at_lab', testIds = [], packageIds = [], ...rest }) {
  const payload = {
    appointment_date: date,
    time_slot_id: slotId,
    collection_method: 'home_collection',
    payment_method: method,
    test_ids: testIds,
    package_ids: packageIds,
    special_instructions: `QA ${RUN_ID}`,
    ...addressPayload(),
    ...rest,
  };
  return payload;
}

/** Fetch catalogue test(s) via public API and pick one available for home collection. */
/** Items array from a paginated API response ({ data: { items, pagination } }). */
export function pageItems(res) {
  return res?.body?.data?.items || [];
}

/** Pagination metadata from a paginated API response. */
export function pageMeta(res) {
  return res?.body?.data?.pagination || {};
}

export async function findHomeCollectionTest() {
  if (ctx.homeTest) return ctx.homeTest;
  const res = await get('/public/tests?home_collection=1&per_page=50&sort=price_asc');
  expectStatus(res, 200, 'public tests');
  const list = pageItems(res);
  expect(list.length > 0, 'No active home-collection test found in catalogue');
  ctx.homeTest = list[0];
  return ctx.homeTest;
}

/**
 * Book an appointment for the current QA patient token. Uses a unique free slot
 * per (patient,date,slot) and records the appointment for cleanup.
 */
export async function bookForPatient(token, patientId, { method = 'pay_at_lab', testIds, packageIds, overrides = {}, offsetDays = 3 } = {}) {
  const test = await findHomeCollectionTest();
  const ids = testIds ?? [Number(test.id)];
  for (let attempt = 0; attempt < 8; attempt++) {
    const { date, slotId } = await findBookableSlot(offsetDays + attempt);
    const key = `${patientId}:${date}:${slotId}`;
    if (ctx.usedSlots.has(key)) continue;
    ctx.usedSlots.add(key);
    const payload = bookingPayload({ date, slotId, method, testIds: ids, packageIds: packageIds || [], ...overrides });
    const res = await post('/patient/appointments', payload, { token });
    if (res.status === 201) {
      ctx.created.appointments.push({ id: res.body.data.id, ref: res.body.data.appointment_ref, patientId, token });
      return { res, payload, test, date, slotId };
    }
    // Slot filled by someone else: try another
    if (res.status === 409 || res.status === 422) continue;
    return { res, payload, test, date, slotId };
  }
  throw new Error('Could not find a free slot for booking');
}

/** Register a QA patient account through the public API. */
export async function registerQaPatient(label = 'p') {
  const email = `qa.${RUN_ID.toLowerCase()}.${label}.${Math.random().toString(36).slice(2, 7)}@${QA_EMAIL_DOMAIN}`;
  const password = 'QaTest@12345';
  const name = `QA Patient ${label.toUpperCase()} ${RUN_ID}`;
  const mobile = `98${Math.floor(10000000 + Math.random() * 89999999)}`;
  const res = await post('/auth/register', {
    name,
    email,
    mobile,
    password,
    password_confirmation: password,
  });
  expectStatus(res, 201, `register QA patient ${label}`);
  const token = res.body.data.token;
  const user = res.body.data.user;
  const me = await get('/patient/profile', { token });
  expectStatus(me, 200, 'QA patient profile');
  const patientId = Number(me.body.data.id);
  const qa = { email, password, token, userId: Number(user.id), patientId, name, mobile, label };
  ctx.qaPatients.push(qa);
  return qa;
}

// ---------------------------------------------------------------------------
// Local DB helpers (mysql CLI) — used only to verify persistence in the local QA DB.
// ---------------------------------------------------------------------------
export function sql(query) {
  return execFileSync('mysql', ['-uroot', '-N', '-B', DB_NAME, '-e', query], { encoding: 'utf8' }).trim();
}

export function sqlJson(query) {
  // No -N here: the header row is required to map column names.
  const out = execFileSync('mysql', ['-uroot', '-B', DB_NAME, '-e', query], { encoding: 'utf8' }).replace(/\r/g, '').trim();
  if (!out) return [];
  const lines = out.split('\n');
  const cols = lines.shift().split('\t');
  return lines.map((line) => {
    const vals = line.split('\t');
    const row = {};
    cols.forEach((c, i) => { row[c] = vals[i] === 'NULL' ? null : vals[i]; });
    return row;
  });
}

export function sqlInt(query) {
  const out = sql(query);
  return out === '' || out === 'NULL' ? 0 : Number(out.split('\n')[0]);
}

export function escapeSql(v) {
  if (v === null || v === undefined) return 'NULL';
  return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

// ---------------------------------------------------------------------------
// Artifacts / results
// ---------------------------------------------------------------------------
export function ensureDirs() {
  for (const d of [ARTIFACTS_DIR, RESULTS_DIR]) if (!existsSync(d)) mkdirSync(d, { recursive: true });
}

export function saveResults(name) {
  ensureDirs();
  RUN.finishedAt = new Date().toISOString();
  const path = join(RESULTS_DIR, `${name}.json`);
  writeFileSync(path, JSON.stringify(RUN, null, 2));
  return path;
}

export function saveArtifact(name, data) {
  ensureDirs();
  const p = join(ARTIFACTS_DIR, name);
  writeFileSync(p, data);
  return p;
}

export function removeFileIfExists(p) {
  try { if (p && existsSync(p)) unlinkSync(p); } catch { /* ignore */ }
}

export function summarize() {
  const count = (s) => RUN.cases.filter((c) => c.status === s).length;
  const executed = RUN.cases.filter((c) => c.status !== 'BLOCKED').length;
  const passed = count('PASS');
  return {
    total: RUN.cases.length,
    passed,
    failed: count('FAIL'),
    blocked: count('BLOCKED'),
    executed,
    passRate: executed ? Number(((passed / executed) * 100).toFixed(1)) : 0,
  };
}
