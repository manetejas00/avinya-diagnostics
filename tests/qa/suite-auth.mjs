// Authentication, session and role-boundary tests.
import {
  tc, api, get, post, expect, expectStatus, login, ACCOUNTS, DEMO_PASSWORD,
  RUN_ID, QA_EMAIL_DOMAIN, ctx, sql, escapeSql, sqlInt, ensureLogin,
} from './lib.mjs';

export async function runAuthSuite() {
  const regEmail = `qa.${RUN_ID.toLowerCase()}.auth@${QA_EMAIL_DOMAIN}`;
  const regPassword = 'QaAuth@12345';
  let regToken;
  let regUserId;

  await tc({
    id: 'AUTH-01', module: 'Authentication', type: 'positive+security',
    scenario: 'Register a new patient account; mass-assignment fields (role_id/is_demo/status) are ignored',
    preconditions: 'API and MySQL are running; register rate limit available.',
    steps: 'POST /auth/register with valid fields plus role_id=1, is_demo=1, status=inactive. Then verify DB role.',
    expected: '201 Created, user role_name=patient, status=active, is_demo=0; DB users.role_id is patient role.',
    severity: 'Critical',
  }, async () => {
    const res = await post('/auth/register', {
      name: 'QA Auth Patient', email: regEmail, mobile: '9876543210',
      password: regPassword, password_confirmation: regPassword,
      role_id: 1, is_demo: 1, status: 'inactive', permissions: ['users.manage'],
    });
    expectStatus(res, 201, 'register');
    expect(res.body.success === true, 'success flag missing');
    const u = res.body.data.user;
    expect(res.body.data.token, 'token not returned');
    expect(u.role_name === 'patient', `role leaked: ${u.role_name}`);
    expect(u.status === 'active', `status=${u.status}`);
    expect(Number(u.is_demo) === 0, `is_demo=${u.is_demo}`);
    expect(!JSON.stringify(u).toLowerCase().includes('password_hash'), 'password_hash exposed in register response');
    const dbRole = sql(`SELECT r.name FROM users u JOIN roles r ON r.id=u.role_id WHERE u.email=${escapeSql(regEmail)}`);
    expect(dbRole === 'patient', `DB role is ${dbRole}`);
    regToken = res.body.data.token;
    regUserId = Number(u.id);
    ctx.created.users.push({ id: regUserId, email: regEmail });
    return { actual: '201; role_name=patient, status=active, is_demo=0; mass-assignment ignored.', evidence: `user id=${u.id}, email=${regEmail}` };
  });

  await tc({
    id: 'AUTH-02', module: 'Authentication', type: 'negative',
    scenario: 'Register with an already registered email is rejected',
    preconditions: 'Seeded patient account exists.',
    steps: `POST /auth/register using ${ACCOUNTS.patient}.`,
    expected: '422 with email field error; no duplicate user created.',
    severity: 'Medium',
  }, async () => {
    const before = sqlInt(`SELECT COUNT(*) FROM users WHERE email=${escapeSql(ACCOUNTS.patient)}`);
    const res = await post('/auth/register', {
      name: 'Dup User', email: ACCOUNTS.patient, mobile: '9876500000',
      password: 'QaTest@12345', password_confirmation: 'QaTest@12345',
    });
    expectStatus(res, 422, 'duplicate register');
    expect(res.body?.errors?.email, 'missing email field error');
    const after = sqlInt(`SELECT COUNT(*) FROM users WHERE email=${escapeSql(ACCOUNTS.patient)}`);
    expect(before === after, 'duplicate user row created');
    return { actual: `422 ${res.body.message}; users count unchanged (${after}).` };
  });

  await tc({
    id: 'AUTH-03', module: 'Authentication', type: 'validation',
    scenario: 'Register with invalid email format is rejected',
    preconditions: 'None.',
    steps: 'POST /auth/register with email "not-an-email".',
    expected: '422 validation error on email field.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/auth/register', {
      name: 'Bad Email', email: 'not-an-email', mobile: '9876500001',
      password: 'QaTest@12345', password_confirmation: 'QaTest@12345',
    });
    expectStatus(res, 422, 'invalid email');
    expect(res.body?.errors?.email, 'missing email error');
    return { actual: `422; errors.email="${res.body.errors.email}"` };
  });

  await tc({
    id: 'AUTH-04', module: 'Authentication', type: 'validation',
    scenario: 'Register with short password (<8 chars) is rejected',
    preconditions: 'None.',
    steps: 'POST /auth/register with 5-character password + confirmation.',
    expected: '422 validation error on password field.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/auth/register', {
      name: 'Short Pw', email: `qa.short.${RUN_ID.toLowerCase()}@${QA_EMAIL_DOMAIN}`, mobile: '9876500002',
      password: 'Ab@12', password_confirmation: 'Ab@12',
    });
    expectStatus(res, 422, 'short password');
    expect(res.body?.errors?.password, 'missing password error');
    return { actual: `422; errors.password="${res.body.errors.password}"` };
  });

  await tc({
    id: 'AUTH-05', module: 'Authentication', type: 'validation',
    scenario: 'Register with mismatched password confirmation is rejected',
    preconditions: 'None.',
    steps: 'POST /auth/register with password != password_confirmation.',
    expected: '422 validation error on password confirmation.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/auth/register', {
      name: 'Mismatch', email: `qa.mismatch.${RUN_ID.toLowerCase()}@${QA_EMAIL_DOMAIN}`, mobile: '9876500003',
      password: 'QaTest@12345', password_confirmation: 'QaTest@99999',
    });
    expectStatus(res, 422, 'password mismatch');
    const field = res.body?.errors?.password || res.body?.errors?.password_confirmation;
    expect(field, 'no password confirmation error returned');
    return { actual: `422; ${JSON.stringify(res.body.errors)}` };
  });

  await tc({
    id: 'AUTH-06', module: 'Authentication', type: 'validation',
    scenario: 'Register with invalid mobile number is rejected',
    preconditions: 'None.',
    steps: 'POST /auth/register with mobile "abc".',
    expected: '422 validation error on mobile field.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/auth/register', {
      name: 'Bad Mobile', email: `qa.mobile.${RUN_ID.toLowerCase()}@${QA_EMAIL_DOMAIN}`, mobile: 'abc',
      password: 'QaTest@12345', password_confirmation: 'QaTest@12345',
    });
    expectStatus(res, 422, 'invalid mobile');
    expect(res.body?.errors?.mobile, 'missing mobile error');
    return { actual: `422; errors.mobile="${res.body.errors.mobile}"` };
  });

  await tc({
    id: 'AUTH-07', module: 'Authentication', type: 'positive',
    scenario: 'Login with valid demo patient credentials returns a token and patient profile id',
    preconditions: 'Seeded demo patient exists.',
    steps: `POST /auth/login with ${ACCOUNTS.patient} / Demo@1234.`,
    expected: '200 with token (64 hex), user.role_name=patient, patient_id present; no password hash returned.',
    severity: 'Critical',
  }, async () => {
    const res = await post('/auth/login', { email: ACCOUNTS.patient, password: DEMO_PASSWORD });
    expectStatus(res, 200, 'login');
    const d = res.body.data;
    expect(/^[a-f0-9]{64}$/.test(d.token), 'token is not 64-char hex');
    expect(d.user.role_name === 'patient', `role=${d.user.role_name}`);
    expect(d.user.patient_id, 'patient_id missing');
    expect(!JSON.stringify(d).includes('password_hash'), 'password_hash leaked');
    ctx.tokens.patient = ctx.tokens.patient || d.token;
    ctx.users.patient = d.user;
    return { actual: '200; token issued; role=patient; patient_id=' + d.user.patient_id, evidence: `expires ${d.token_expires_at}` };
  });

  await tc({
    id: 'AUTH-08', module: 'Authentication', type: 'negative',
    scenario: 'Login with wrong password is rejected with generic message',
    preconditions: 'Seeded staff account exists.',
    steps: 'POST /auth/login with labadmin email + wrong password (once, to stay within rate limit).',
    expected: '401 "Invalid email or password."; no token returned.',
    severity: 'High',
  }, async () => {
    const res = await post('/auth/login', { email: ACCOUNTS.labadmin, password: 'DefinitelyWrong@1' });
    expectStatus(res, 401, 'wrong password');
    expect(res.body?.data?.token === undefined || res.body?.data?.token === null, 'token returned on failure');
    expect(/invalid email or password/i.test(res.body?.message || ''), `unexpected message: ${res.body?.message}`);
    return { actual: `401; message="${res.body.message}"` };
  });

  await tc({
    id: 'AUTH-09', module: 'Authentication', type: 'negative',
    scenario: 'Login with unknown email returns the same generic error (no account enumeration)',
    preconditions: 'None.',
    steps: 'POST /auth/login with a random unregistered email.',
    expected: '401 with identical generic message.',
    severity: 'Medium',
  }, async () => {
    const email = `qa.nouser.${RUN_ID.toLowerCase()}@${QA_EMAIL_DOMAIN}`;
    const res = await post('/auth/login', { email, password: 'Whatever@123' });
    expectStatus(res, 401, 'unknown email');
    expect(/invalid email or password/i.test(res.body?.message || ''), `unexpected message: ${res.body?.message}`);
    return { actual: `401; message="${res.body.message}"` };
  });

  await tc({
    id: 'AUTH-10', module: 'Authentication', type: 'validation',
    scenario: 'Login with missing password is rejected by validation',
    preconditions: 'None.',
    steps: `POST /auth/login with email only.`,
    expected: '422 validation error on password.',
    severity: 'Low',
  }, async () => {
    const res = await post('/auth/login', { email: ACCOUNTS.patient });
    expectStatus(res, 422, 'missing password');
    expect(res.body?.errors?.password, 'missing password error');
    return { actual: `422; errors.password="${res.body.errors.password}"` };
  });

  await tc({
    id: 'AUTH-11', module: 'Authentication', type: 'security',
    scenario: 'Login brute-force is rate limited after 5 failed attempts',
    preconditions: 'Rate limiter table available (reset at start of QA run).',
    steps: 'Send 5 failed logins then a 6th for the same random email.',
    expected: 'First 5 return 401; 6th returns 429 with Retry-After header.',
    severity: 'High',
  }, async () => {
    const email = `qa.ratelimit.${RUN_ID.toLowerCase()}@${QA_EMAIL_DOMAIN}`;
    const statuses = [];
    for (let i = 0; i < 5; i++) {
      const r = await post('/auth/login', { email, password: 'BadPass@123' });
      statuses.push(r.status);
    }
    const sixth = await post('/auth/login', { email, password: 'BadPass@123' });
    statuses.push(sixth.status);
    expect(JSON.stringify(statuses) === JSON.stringify([401, 401, 401, 401, 401, 429]), `statuses=${statuses.join(',')}`);
    expect(Number(sixth.headers['retry-after']) > 0, 'Retry-After header missing');
    return { actual: `statuses=${statuses.join(',')} Retry-After=${sixth.headers['retry-after']}`, evidence: `body="${sixth.body?.message}"` };
  });

  await tc({
    id: 'AUTH-12', module: 'Authentication', type: 'positive',
    scenario: 'GET /auth/me with valid token returns the signed-in user',
    preconditions: 'Patient token obtained via login.',
    steps: 'GET /auth/me with Bearer token.',
    expected: '200 with user email and permissions array; no password hash.',
    severity: 'High',
  }, async () => {
    const token = await ensureLogin('patient');
    const res = await get('/auth/me', { token });
    expectStatus(res, 200, 'me');
    expect(res.body.data.email === ACCOUNTS.patient, `email=${res.body.data.email}`);
    expect(Array.isArray(res.body.data.permissions), 'permissions missing');
    expect(!JSON.stringify(res.body.data).includes('password_hash'), 'password_hash leaked');
    return { actual: `200; email=${res.body.data.email}; role=${res.body.data.role_name}` };
  });

  await tc({
    id: 'AUTH-13', module: 'Authentication', type: 'negative',
    scenario: 'GET /auth/me without a token is rejected',
    preconditions: 'None.',
    steps: 'GET /auth/me with no Authorization header.',
    expected: '401 Authentication required.',
    severity: 'High',
  }, async () => {
    const res = await get('/auth/me');
    expectStatus(res, 401, 'me no token');
    return { actual: `401; message="${res.body?.message}"` };
  });

  await tc({
    id: 'AUTH-14', module: 'Authentication', type: 'negative',
    scenario: 'GET /auth/me with malformed/invalid token is rejected',
    preconditions: 'None.',
    steps: 'GET /auth/me with Bearer "not-a-token" and with 64-hex unknown token.',
    expected: '401 for both.',
    severity: 'High',
  }, async () => {
    const a = await get('/auth/me', { token: 'not-a-token' });
    const b = await get('/auth/me', { token: 'a'.repeat(64) });
    expectStatus(a, 401, 'malformed token');
    expectStatus(b, 401, 'unknown token');
    return { actual: `malformed=${a.status}, unknown=${b.status}` };
  });

  await tc({
    id: 'AUTH-15', module: 'Authentication', type: 'negative',
    scenario: 'Change password with wrong current password is rejected',
    preconditions: 'Fresh QA auth user exists.',
    steps: 'POST /auth/change-password with wrong current_password and valid new password.',
    expected: '422 current_password error; password unchanged.',
    severity: 'High',
  }, async () => {
    const res = await post('/auth/change-password', {
      current_password: 'WrongCurrent@1', password: 'QaNewPass@12345', password_confirmation: 'QaNewPass@12345',
    }, { token: regToken });
    expectStatus(res, 422, 'wrong current password');
    expect(res.body?.errors?.current_password, 'missing current_password error');
    return { actual: `422; errors.current_password="${res.body.errors.current_password}"` };
  });

  await tc({
    id: 'AUTH-16', module: 'Authentication', type: 'positive',
    scenario: 'Change password rotates the token and invalidates previous sessions',
    preconditions: 'Fresh QA auth user exists with known password.',
    steps: 'POST /auth/change-password with correct current password; then call /auth/me with the old and new tokens.',
    expected: '200 with new token; old token returns 401; new token works.',
    severity: 'High',
  }, async () => {
    const oldToken = regToken;
    const res = await post('/auth/change-password', {
      current_password: regPassword, password: 'QaNewPass@12345', password_confirmation: 'QaNewPass@12345',
    }, { token: oldToken });
    expectStatus(res, 200, 'change password');
    const newToken = res.body.data.token;
    expect(newToken && newToken !== oldToken, 'no new token issued');
    const oldMe = await get('/auth/me', { token: oldToken });
    const newMe = await get('/auth/me', { token: newToken });
    expectStatus(oldMe, 401, 'old token after change');
    expectStatus(newMe, 200, 'new token');
    regToken = newToken;
    return { actual: '200; new token works, old token revoked (401).', evidence: `user id=${regUserId}` };
  });

  await tc({
    id: 'AUTH-17', module: 'Authentication', type: 'positive',
    scenario: 'Login works with the new password and fails with the old password',
    preconditions: 'Password was changed in AUTH-16.',
    steps: 'POST /auth/login with new password; then with old password.',
    expected: 'New password -> 200; old password -> 401.',
    severity: 'High',
  }, async () => {
    const ok = await login(regEmail, 'QaNewPass@12345');
    expect(ok.token, 'no token');
    const bad = await post('/auth/login', { email: regEmail, password: regPassword });
    expectStatus(bad, 401, 'old password login');
    return { actual: `new password 200; old password ${bad.status}` };
  });

  await tc({
    id: 'AUTH-18', module: 'Authentication', type: 'positive',
    scenario: 'Logout revokes the session token',
    preconditions: 'Signed-in QA auth user.',
    steps: 'Login, POST /auth/logout with token, then GET /auth/me with same token.',
    expected: 'Logout 200; subsequent /auth/me returns 401.',
    severity: 'High',
  }, async () => {
    const l = await login(regEmail, 'QaNewPass@12345');
    const out = await post('/auth/logout', {}, { token: l.token });
    expectStatus(out, 200, 'logout');
    const me = await get('/auth/me', { token: l.token });
    expectStatus(me, 401, 'me after logout');
    return { actual: `logout=200, me=${me.status}` };
  });

  await tc({
    id: 'AUTH-19', module: 'Authentication', type: 'negative',
    scenario: 'Expired session token is rejected',
    preconditions: 'Signed-in QA auth user (token row exists).',
    steps: 'Login, set auth_tokens.expires_at to the past in local DB, call /auth/me.',
    expected: '401 Authentication required.',
    severity: 'High',
  }, async () => {
    const l = await login(regEmail, 'QaNewPass@12345');
    sql(`UPDATE auth_tokens SET expires_at = '2020-01-01 00:00:00' WHERE user_id = ${Number(regUserId)} AND revoked_at IS NULL`);
    const affected = sqlInt(`SELECT COUNT(*) FROM auth_tokens WHERE user_id = ${Number(regUserId)} AND expires_at < NOW()`);
    expect(affected > 0, 'no token row expired');
    const me = await get('/auth/me', { token: l.token });
    expectStatus(me, 401, 'expired token');
    return { actual: `expired token -> ${me.status}` };
  });

  await tc({
    id: 'AUTH-20', module: 'Authorization', type: 'security',
    scenario: 'Patient token cannot access admin endpoints',
    preconditions: 'Patient token available.',
    steps: 'GET /admin/dashboard, /admin/users, /admin/payments as patient.',
    expected: '403 Forbidden for all admin endpoints.',
    severity: 'Critical',
  }, async () => {
    const token = await ensureLogin('patient');
    const results = {};
    for (const p of ['/admin/dashboard', '/admin/users', '/admin/payments']) {
      const r = await get(p, { token });
      results[p] = r.status;
      expectStatus(r, 403, p);
    }
    return { actual: JSON.stringify(results) };
  });

  await tc({
    id: 'AUTH-21', module: 'Authorization', type: 'security',
    scenario: 'Role-based restrictions: CRM cannot manage tests; technician cannot manage users; technician can view appointments',
    preconditions: 'Demo staff accounts exist.',
    steps: 'CRM POST /admin/tests; technician GET /admin/users; technician GET /admin/appointments.',
    expected: 'CRM tests=403; technician users=403; technician appointments=200.',
    severity: 'High',
  }, async () => {
    const crm = await ensureLogin('crm');
    const tech = await ensureLogin('technician');
    const r1 = await post('/admin/tests', { name: 'X' }, { token: crm });
    const r2 = await get('/admin/users', { token: tech });
    const r3 = await get('/admin/appointments', { token: tech });
    expectStatus(r1, 403, 'crm create test');
    expectStatus(r2, 403, 'tech users');
    expectStatus(r3, 200, 'tech appointments');
    return { actual: `crm create test=${r1.status}, tech users=${r2.status}, tech appointments=${r3.status}` };
  });

  await tc({
    id: 'AUTH-22', module: 'Authorization', type: 'positive',
    scenario: 'Staff accounts can sign in and are routed to staff roles; inactive users cannot sign in',
    preconditions: 'Dedicated QA user created via admin API and then set inactive.',
    steps: 'Superadmin creates a CRM QA user; login succeeds; update user status=inactive; login again.',
    expected: 'Active login 200; inactive login 403 "deactivated/disabled".',
    severity: 'High',
  }, async () => {
    const admin = await ensureLogin('superadmin');
    const rolesRes = await get('/admin/roles', { token: admin });
    expectStatus(rolesRes, 200, 'roles');
    const roles = rolesRes.body.data || [];
    const crmRole = roles.find((r) => r.name === 'crm');
    expect(crmRole, 'crm role missing');
    const email = `qa.staff.${RUN_ID.toLowerCase()}@${QA_EMAIL_DOMAIN}`;
    const created = await post('/admin/users', {
      name: 'QA Inactive Staff', email, phone: '9800000000',
      password: 'QaStaff@12345', password_confirmation: 'QaStaff@12345', role_id: Number(crmRole.id), status: 'active',
    }, { token: admin });
    expectStatus(created, 201, 'create staff');
    const uid = Number(created.body.data.id);
    ctx.created.users.push({ id: uid, email });
    const activeLogin = await post('/auth/login', { email, password: 'QaStaff@12345' });
    expectStatus(activeLogin, 200, 'active staff login');
    const upd = await api('PUT', `/admin/users/${uid}`, { token: admin, body: { status: 'inactive' } });
    expectStatus(upd, 200, 'deactivate user');
    const inactiveLogin = await post('/auth/login', { email, password: 'QaStaff@12345' });
    expectStatus(inactiveLogin, 403, 'inactive login');
    return { actual: `active=200, inactive=${inactiveLogin.status} (${inactiveLogin.body?.message})` };
  });

  await tc({
    id: 'AUTH-23', module: 'Authentication', type: 'negative',
    scenario: 'Patient and admin endpoints reject unauthenticated requests',
    preconditions: 'None.',
    steps: 'Call /patient/profile, /patient/appointments, /admin/appointments, /admin/settings without token.',
    expected: '401 for each protected endpoint.',
    severity: 'Critical',
  }, async () => {
    const out = {};
    for (const p of ['/patient/profile', '/patient/appointments', '/admin/appointments', '/admin/settings']) {
      const r = await get(p);
      out[p] = r.status;
      expectStatus(r, 401, p);
    }
    return { actual: JSON.stringify(out) };
  });
}
