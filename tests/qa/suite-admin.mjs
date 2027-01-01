// Admin dashboard, catalogue, CRM, reports, users, settings and RBAC tests.
import { join } from 'node:path';
import {
  tc, api, get, post, put, del, expect, expectStatus, ctx, sql, sqlJson, sqlInt, escapeSql,
  findHomeCollectionTest, findBookableSlot, bookingPayload, istDate, ensureLogin, ACCOUNTS, RUN_ID, QA_DIR,
  pageItems, pageMeta,
} from './lib.mjs';

// Minimal valid PDF (magic bytes + minimal objects) accepted by finfo/Upload::pdf.
const PDF_BYTES = Buffer.from(
  '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n' +
  '2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n' +
  'xref\n0 3\n0000000000 65535 f \n0000000015 00000 n \n0000000064 00000 n \n' +
  'trailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n120\n%%EOF\n',
  'binary',
);

function uploadForm(buffer, filename, type = 'application/pdf') {
  const form = new FormData();
  form.append('file', new Blob([buffer], { type }), filename);
  return form;
}

function createdLists() {
  ctx.created.patients = ctx.created.patients || [];
  ctx.created.reports = ctx.created.reports || [];
  return ctx.created;
}

export async function runAdminSuite() {
  const created = createdLists();
  const admin = await ensureLogin('superadmin');
  const labadmin = await ensureLogin('labadmin');
  const crm = await ensureLogin('crm');
  const tech = await ensureLogin('technician');
  const collector = await ensureLogin('collector');
  const qa = ctx.qa;
  expect(qa && ctx.adminApptReady !== false, 'Admin suite requires the booking suite context (run via run-all.mjs)');
  const homeTest = await findHomeCollectionTest();

  // ---------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-01', module: 'Admin Dashboard', type: 'positive',
    scenario: 'Super admin dashboard returns cards, charts, secondary metrics and recent appointments',
    preconditions: 'Super admin signed in; bookings exist.',
    steps: 'GET /admin/dashboard as super admin.',
    expected: '200; role_scoped=false; cards/charts/secondary arrays present; Total Revenue card present; recent_appointments array with labels.',
    severity: 'High',
  }, async () => {
    const res = await get('/admin/dashboard', { token: admin });
    expectStatus(res, 200, 'dashboard');
    const d = res.body.data;
    expect(d.role_scoped === false, 'role_scoped not false for super admin');
    expect(Array.isArray(d.cards) && d.cards.length >= 9, `cards=${d.cards?.length}`);
    expect(d.cards.some((c) => c.key === 'total_revenue' && c.label.includes('Revenue')), 'revenue card missing');
    for (const k of ['daily_bookings', 'weekly_bookings', 'monthly_bookings', 'popular_tests', 'status_distribution', 'revenue_monthly']) {
      expect(Array.isArray(d.charts?.[k]), `chart ${k} missing`);
    }
    expect(d.secondary && typeof d.secondary.total_patients === 'number', 'secondary metrics missing');
    expect(Array.isArray(d.recent_appointments) && d.recent_appointments.length >= 1, 'recent appointments missing');
    expect(d.recent_appointments[0].status_label && d.recent_appointments[0].payment_status_label, 'labels missing on recent appointments');
    return { actual: `200; cards=${d.cards.length}, charts=${Object.keys(d.charts).length}, recent=${d.recent_appointments.length}`, evidence: `rt=${res.ms}ms` };
  });

  await tc({
    id: 'ADM-02', module: 'Admin Dashboard', type: 'positive',
    scenario: 'Collection staff dashboard is role-scoped to assigned collections',
    preconditions: 'Collection staff signed in.',
    steps: 'GET /admin/dashboard as collector1.',
    expected: '200; role_scoped=true; collection-specific cards; no revenue card; recent list only own assigned collections.',
    severity: 'High',
  }, async () => {
    const res = await get('/admin/dashboard', { token: collector });
    expectStatus(res, 200, 'collector dashboard');
    const d = res.body.data;
    expect(d.role_scoped === true, 'collector dashboard not scoped');
    const keys = d.cards.map((c) => c.key);
    expect(keys.includes('assigned_collections') && keys.includes('collected'), `cards=${keys.join(',')}`);
    expect(!keys.includes('total_revenue'), 'revenue card exposed to collection staff');
    const collectorUserId = ctx.users.collector.id;
    const staffId = sqlInt(`SELECT id FROM collection_staff WHERE user_id=${Number(collectorUserId)} AND deleted_at IS NULL`);
    for (const a of d.recent_appointments || []) {
      const owner = sqlInt(`SELECT collection_agent_id FROM appointments WHERE id=${Number(a.id)}`);
      expect(owner === staffId, `collector dashboard leaked appointment ${a.id} (agent ${owner})`);
    }
    return { actual: `200; scoped=true; cards=${keys.join(',')}; recent=${d.recent_appointments.length} (all assigned to staff ${staffId})` };
  });

  // ---------------------------------------------------------------------
  // Appointments list / detail / export / receipt
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-03', module: 'Appointments', type: 'positive',
    scenario: 'Admin appointments list paginates, searches and filters by status/payment',
    preconditions: 'QA patient bookings exist.',
    steps: 'GET /admin/appointments with search, status, payment_status filters and per_page cap.',
    expected: '200 paginated; search finds the booked reference; status filter returns only matching; cap enforced.',
    severity: 'High',
  }, async () => {
    const ref = ctx.codBooking.appointment_ref;
    const search = await get(`/admin/appointments?search=${encodeURIComponent(ref)}`, { token: admin });
    expectStatus(search, 200, 'appointment search');
    const found = pageItems(search).find((a) => a.appointment_ref === ref);
    expect(found, 'booking missing from admin list');
    expect(found.patient_name && found.tests_summary && found.status_label, 'list row fields missing');
    const paid = await get('/admin/appointments?payment_status=paid&per_page=50', { token: admin });
    expectStatus(paid, 200, 'payment_status filter');
    expect(pageItems(paid).some((a) => a.appointment_ref === ref), 'paid booking missing');
    for (const a of pageItems(paid)) expect(a.payment_status === 'paid', `filter leaked payment_status=${a.payment_status}`);
    const cancelled = await get('/admin/appointments?status=cancelled&per_page=50', { token: admin });
    expectStatus(cancelled, 200, 'status filter');
    for (const a of pageItems(cancelled)) expect(a.status === 'cancelled', `filter leaked status=${a.status}`);
    const big = await get('/admin/appointments?per_page=500', { token: admin });
    expect(Number(pageMeta(big).per_page) <= 100, `per_page not capped: ${pageMeta(big).per_page}`);
    return { actual: `search found ${ref}; paid filter=${pageItems(paid).length}; cancelled filter=${pageItems(cancelled).length}; per_page(500)->${pageMeta(big).per_page}` };
  });

  await tc({
    id: 'ADM-04', module: 'Appointments', type: 'positive',
    scenario: 'Admin appointment detail exposes items, payments, invoice, sample, report, progress and history',
    preconditions: 'QA patient booking exists.',
    steps: `GET /admin/appointments/${ctx.cardBooking.id}.`,
    expected: '200; items/payments/invoice/report/sample_collection/progress/status_history present; simulated payment reference visible; no password fields.',
    severity: 'High',
  }, async () => {
    const res = await get(`/admin/appointments/${ctx.cardBooking.id}`, { token: admin });
    expectStatus(res, 200, 'appointment detail');
    const a = res.body.data;
    expect(a.items.length >= 1 && a.items[0].test_name, 'items missing');
    expect(a.payments.length >= 1 && a.payments[0].status === 'paid' && String(a.payments[0].reference).startsWith('SIM-'), 'payment details missing');
    expect(a.invoice && a.invoice.status === 'paid', 'invoice missing');
    expect(a.sample_collection && a.sample_collection.sample_ref, 'sample collection missing');
    expect(a.report && a.report.report_number, 'report record missing');
    expect(Array.isArray(a.progress) && a.progress.length >= 12, 'progress tracker missing');
    expect(Array.isArray(a.status_history) && a.status_history.length >= 1, 'status history missing');
    expect(!/password_hash|password/i.test(JSON.stringify(a)), 'password fields in appointment detail');
    return { actual: `200; ${a.appointment_ref} status=${a.status}, payment=${a.payments[0].method}/${a.payments[0].status}, sample=${a.sample_collection.status}, report=${a.report.status}` };
  });

  await tc({
    id: 'ADM-05', module: 'Appointments', type: 'positive',
    scenario: 'Home collections endpoint lists only home collection appointments',
    preconditions: 'Home collection bookings exist.',
    steps: 'GET /admin/home-collections?per_page=50.',
    expected: '200 paginated; every row collection_method=home_collection.',
    severity: 'Medium',
  }, async () => {
    const res = await get('/admin/home-collections?per_page=50', { token: admin });
    expectStatus(res, 200, 'home collections');
    expect(pageItems(res).length > 0, 'no home collections returned');
    for (const a of pageItems(res)) expect(a.collection_method === 'home_collection', `non-home row: ${a.collection_method}`);
    return { actual: `200; ${pageItems(res).length} home collection rows (of ${pageMeta(res).total})` };
  });

  await tc({
    id: 'ADM-06', module: 'Appointments', type: 'positive+security',
    scenario: 'Appointments CSV export includes QA booking, is permission-gated and uses CSV content type',
    preconditions: 'QA booking exists; technician lacks appointments.export.',
    steps: 'GET /admin/appointments/export?search=<ref> as super admin; repeat as technician.',
    expected: 'Admin: 200 text/csv attachment with header row and booking ref; technician: 403.',
    severity: 'Medium',
  }, async () => {
    const ref = ctx.codBooking.appointment_ref;
    const ok = await get(`/admin/appointments/export?search=${encodeURIComponent(ref)}`, { token: admin });
    expectStatus(ok, 200, 'export');
    expect((ok.headers['content-type'] || '').includes('text/csv'), `content-type=${ok.headers['content-type']}`);
    expect((ok.headers['content-disposition'] || '').includes('attachment'), 'not an attachment');
    expect(ok.text.includes('Appointment ID') && ok.text.includes(ref), 'CSV missing header or booking row');
    const denied = await get('/admin/appointments/export', { token: tech });
    expectStatus(denied, 403, 'technician export');
    return { actual: `200 text/csv (${ok.bytes} bytes, contains ${ref}); technician=403` };
  });

  await tc({
    id: 'ADM-07', module: 'Appointments', type: 'positive',
    scenario: 'Appointment receipt returns billing summary for simulated payment',
    preconditions: 'QA booking with simulated paid payment exists.',
    steps: `GET /admin/appointments/${ctx.onlineBooking.id}/receipt.`,
    expected: '200; receipt includes appointment_ref, patient, items, total and paid payment details.',
    severity: 'Medium',
  }, async () => {
    const res = await get(`/admin/appointments/${ctx.onlineBooking.id}/receipt`, { token: admin });
    expectStatus(res, 200, 'receipt');
    const r = res.body.data;
    const flat = JSON.stringify(r);
    expect(flat.includes(ctx.onlineBooking.appointment_ref) || r.appointment_ref === ctx.onlineBooking.appointment_ref, 'receipt missing ref');
    expect(r.total !== undefined || r.total_amount !== undefined, 'receipt missing total');
    expect(/SIM-/.test(flat), 'receipt missing simulated payment reference');
    return { actual: `200; receipt keys=${Object.keys(r).slice(0, 12).join(',')}` };
  });

  // ---------------------------------------------------------------------
  // Admin-created appointments
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-08', module: 'Appointments', type: 'integration',
    scenario: 'Admin creates an appointment for an existing patient with simulated COD payment',
    preconditions: 'Super admin signed in; free slot; QA patient A exists.',
    steps: 'POST /admin/appointments with patient_id, home collection address and payment_method=cod.',
    expected: '201; appointment paid (simulated) with SIM- reference; booked_by = admin; recorded in appointment_tests/invoices/payments.',
    severity: 'Critical',
  }, async () => {
    const slot = await findBookableSlot(12);
    const payload = bookingPayload({ date: slot.date, slotId: slot.slotId, method: 'cod', testIds: [Number(homeTest.id)] });
    payload.patient_id = qa.p1.patientId;
    payload.contact_name = 'QA Patient A';
    payload.contact_mobile = qa.p1.mobile;
    const res = await post('/admin/appointments', payload, { token: admin });
    expectStatus(res, 201, 'admin booking');
    const d = res.body.data;
    expect(d.appointment_ref && d.patient_id === qa.p1.patientId, 'appointment not linked to patient');
    expect(d.payment_method === 'cod' && d.payment_status === 'paid', `payment ${d.payment_method}/${d.payment_status}`);
    const pay = d.payments[0];
    expect(pay && pay.status === 'paid' && String(pay.reference).startsWith(`SIM-${d.appointment_ref}-`), 'simulated payment missing');
    expect(/QA only/.test(pay.notes || '') && pay.paid_at, 'simulation notes/paid_at missing');
    expect(Number(d.booked_by_user_id) === Number(ctx.users.superadmin.id), 'booked_by not admin');
    expect(d.invoice && d.invoice.status === 'paid', 'invoice not paid');
    ctx.adminAppt = d;
    created.appointments.push({ id: d.id, ref: d.appointment_ref, patientId: qa.p1.patientId, token: qa.p1.token });
    return { actual: `201; ${d.appointment_ref}; status=${d.status}; paid via ${pay.method}; ref=${pay.reference}`, evidence: `appointment id=${d.id}` };
  });

  await tc({
    id: 'ADM-09', module: 'Appointments', type: 'positive',
    scenario: 'Admin creates an appointment together with a new inline patient',
    preconditions: 'Super admin signed in; free slot.',
    steps: 'POST /admin/appointments with patient{full_name, mobile, email, gender} and COD payment.',
    expected: '201; new patient row created and linked; appointment paid (simulated).',
    severity: 'High',
  }, async () => {
    const date = istDate(12);
    const info = await get(`/public/time-slots?date=${date}`);
    const slots = info.body?.data?.slots || [];
    const slot = slots.find((s) => Number(s.remaining) > 0 && Number(s.id) !== Number(ctx.adminAppt.time_slot_id)) || slots.find((s) => Number(s.remaining) > 0);
    expect(slot, 'no free slot for inline patient booking');
    const mobile = `97${Math.floor(10000000 + Math.random() * 89999999)}`;
    const email = `qa.${RUN_ID.toLowerCase()}.admin${Math.floor(Math.random() * 9000)}@example.test`;
    const payload = bookingPayload({ date, slotId: Number(slot.id), method: 'cod', testIds: [Number(homeTest.id)] });
    payload.patient = { full_name: `QA Admin Patient ${RUN_ID}`, mobile, email, gender: 'female' };
    payload.contact_name = 'QA Admin Patient';
    payload.contact_mobile = mobile;
    const res = await post('/admin/appointments', payload, { token: admin });
    expectStatus(res, 201, 'inline patient booking');
    const d = res.body.data;
    expect(d.patient_id > 0 && d.patient_name === `QA Admin Patient ${RUN_ID}`, `patient not created/linked: ${d.patient_name}`);
    expect(sqlInt(`SELECT COUNT(*) FROM patients WHERE id=${Number(d.patient_id)} AND email=${escapeSql(email)}`) === 1, 'patient row missing in DB');
    expect(d.payment_status === 'paid', 'payment not simulated as paid');
    created.patients.push({ id: d.patient_id, email });
    created.appointments.push({ id: d.id, ref: d.appointment_ref, patientId: d.patient_id });
    ctx.inlinePatientAppt = d;
    return { actual: `201; patient id=${d.patient_id} created; ${d.appointment_ref} paid (SIM)` };
  });

  await tc({
    id: 'ADM-10', module: 'Appointments', type: 'validation',
    scenario: 'Admin booking rejects missing patient and unsupported payment method',
    preconditions: 'Super admin signed in.',
    steps: 'POST /admin/appointments without patient info; POST with patient_id but payment_method=bitcoin.',
    expected: '422 patient errors; 422 payment_method error; no appointments created.',
    severity: 'Medium',
  }, async () => {
    const before = sqlInt('SELECT COUNT(*) FROM appointments');
    const date = istDate(12);
    const info = await get(`/public/time-slots?date=${date}`);
    const slot = (info.body?.data?.slots || []).find((s) => Number(s.remaining) > 0);
    const base = bookingPayload({ date, slotId: Number(slot.id), method: 'cod', testIds: [Number(homeTest.id)] });
    const noPatient = await post('/admin/appointments', base, { token: admin });
    expectStatus(noPatient, 422, 'no patient');
    expect(noPatient.body?.errors?.patient_id, 'no patient_id error');
    const badMethod = await post('/admin/appointments', { ...base, patient_id: qa.p2.patientId, payment_method: 'bitcoin' }, { token: admin });
    expectStatus(badMethod, 422, 'bad method');
    expect(badMethod.body?.errors?.payment_method, 'no payment_method error');
    expect(sqlInt('SELECT COUNT(*) FROM appointments') === before, 'appointments created despite validation errors');
    return { actual: `no patient=422, bad method=422; appointment count unchanged (${before})` };
  });

  // ---------------------------------------------------------------------
  // Assignment, status flow, sample flow, report flow (on ctx.adminAppt)
  // ---------------------------------------------------------------------
  let staffId;
  await tc({
    id: 'ADM-11', module: 'Appointments', type: 'positive',
    scenario: 'Assigning a collection agent updates appointment and sample collection',
    preconditions: 'Admin-created appointment exists; collector1 active.',
    steps: 'GET /admin/collection-staff; POST /admin/appointments/{id}/assign-agent.',
    expected: '200; status=collection_agent_assigned; agent set; sample assigned to staff; visible in admin samples list.',
    severity: 'High',
  }, async () => {
    const staff = await get('/admin/collection-staff', { token: admin });
    expectStatus(staff, 200, 'collection staff list');
    const me = staff.body.data.find((s) => Number(s.user_id) === Number(ctx.users.collector.id));
    expect(me, 'collector1 staff profile not found');
    staffId = Number(me.id);
    const res = await post(`/admin/appointments/${ctx.adminAppt.id}/assign-agent`, { staff_id: staffId, note: 'QA assignment' }, { token: admin });
    expectStatus(res, 200, 'assign agent');
    const d = res.body.data;
    expect(d.collection_agent_id === staffId, 'agent not set');
    expect(d.status === 'collection_agent_assigned', `status=${d.status}`);
    expect(d.sample_collection && d.sample_collection.staff_id === staffId && d.sample_collection.status === 'assigned', `sample=${d.sample_collection?.status}/${d.sample_collection?.staff_id}`);
    const samples = await get(`/admin/samples?search=${encodeURIComponent(ctx.adminAppt.appointment_ref)}`, { token: admin });
    expectStatus(samples, 200, 'samples search');
    expect(pageItems(samples).some((s) => s.appointment_ref === ctx.adminAppt.appointment_ref), 'sample not listed');
    const invalid = await post(`/admin/appointments/${ctx.adminAppt.id}/assign-agent`, { staff_id: 999999 }, { token: admin });
    expectStatus(invalid, 422, 'invalid staff');
    ctx.adminAppt.sample_collection = d.sample_collection;
    ctx.adminAppt.status = d.status;
    ctx.adminAppt.collection_agent_id = staffId;
    return { actual: `200; agent=${me.name} (staff ${staffId}); status=${d.status}; sample=${d.sample_collection.status}` };
  });

  await tc({
    id: 'ADM-12', module: 'Appointments', type: 'negative',
    scenario: 'Status update rejects invalid status, same status and report-ready before a report file exists',
    preconditions: 'Assigned appointment exists.',
    steps: 'POST /admin/appointments/{id}/status with invalid, same, report_ready and report_delivered.',
    expected: 'Invalid=422; same=422; report_ready=422 (no file); report_delivered=422 (no file).',
    severity: 'Medium',
  }, async () => {
    const id = ctx.adminAppt.id;
    const invalid = await post(`/admin/appointments/${id}/status`, { status: 'teleported' }, { token: admin });
    expectStatus(invalid, 422, 'invalid status');
    const same = await post(`/admin/appointments/${id}/status`, { status: 'collection_agent_assigned' }, { token: admin });
    expectStatus(same, 422, 'same status');
    const ready = await post(`/admin/appointments/${id}/status`, { status: 'report_ready' }, { token: admin });
    expectStatus(ready, 422, 'report_ready without file');
    expect(/report/i.test(ready.body?.message || ''), `message=${ready.body?.message}`);
    const delivered = await post(`/admin/appointments/${id}/status`, { status: 'report_delivered' }, { token: admin });
    expectStatus(delivered, 422, 'report_delivered without file');
    return { actual: `invalid=422, same=422, report_ready=422 "${ready.body.message}", report_delivered=422` };
  });

  await tc({
    id: 'ADM-13', module: 'Samples', type: 'integration',
    scenario: 'Sample collection status flow advances appointment through sample_collected to sample_received',
    preconditions: 'Assigned sample exists.',
    steps: 'POST /admin/samples/{id}/status collected; repeat same; received_at_lab with handover notes; check appointment status.',
    expected: 'collected -> 200 & appointment sample_collected; repeat -> 422; received_at_lab -> 200 with handover saved & appointment sample_received.',
    severity: 'High',
  }, async () => {
    const sampleId = Number(ctx.adminAppt.sample_collection.id);
    const c1 = await post(`/admin/samples/${sampleId}/status`, { status: 'collected', note: 'QA sample collected' }, { token: admin });
    expectStatus(c1, 200, 'sample collected');
    expect(c1.body.data.status === 'collected', `sample status=${c1.body.data.status}`);
    expect(c1.body.data.appointment_status === 'sample_collected', `appointment=${c1.body.data.appointment_status}`);
    expect(c1.body.data.collected_at, 'collected_at missing');
    const dup = await post(`/admin/samples/${sampleId}/status`, { status: 'collected' }, { token: admin });
    expectStatus(dup, 422, 'duplicate sample status');
    const invalid = await post(`/admin/samples/${sampleId}/status`, { status: 'lost' }, { token: admin });
    expectStatus(invalid, 422, 'invalid sample status');
    const c2 = await post(`/admin/samples/${sampleId}/status`, { status: 'received_at_lab', note: 'QA received', handover_notes: 'Handed to lab by QA' }, { token: admin });
    expectStatus(c2, 200, 'sample received');
    expect(c2.body.data.status === 'received_at_lab', `sample status=${c2.body.data.status}`);
    expect(c2.body.data.appointment_status === 'sample_received', `appointment=${c2.body.data.appointment_status}`);
    expect(c2.body.data.handover && c2.body.data.handover.notes === 'Handed to lab by QA' && c2.body.data.handover.handed_over_at, 'handover not saved');
    ctx.adminAppt.status = 'sample_received';
    return { actual: `sample ${sampleId}: collected (appt sample_collected) -> received_at_lab (appt sample_received, handover saved); same=422, invalid=422` };
  });

  let reportId;
  await tc({
    id: 'ADM-14', module: 'Reports', type: 'negative',
    scenario: 'Report verification/publish/deliver gates are enforced before upload/verification',
    preconditions: 'Report record exists in pending state.',
    steps: 'POST /admin/reports/{id}/verify, /publish, /deliver without an uploaded file.',
    expected: 'verify -> 422; publish -> 422; deliver -> 409.',
    severity: 'High',
  }, async () => {
    const appt = await get(`/admin/appointments/${ctx.adminAppt.id}`, { token: admin });
    reportId = Number(appt.body.data.report.id);
    expect(reportId > 0, 'report id missing');
    const verify = await post(`/admin/reports/${reportId}/verify`, {}, { token: admin });
    expectStatus(verify, 422, 'verify before upload');
    const publish = await post(`/admin/reports/${reportId}/publish`, {}, { token: admin });
    expectStatus(publish, 422, 'publish before upload');
    const deliver = await post(`/admin/reports/${reportId}/deliver`, {}, { token: admin });
    expectStatus(deliver, 409, 'deliver before publish');
    return { actual: `verify=422 "${verify.body.message}", publish=422 "${publish.body.message}", deliver=409 "${deliver.body.message}"` };
  });

  await tc({
    id: 'ADM-15', module: 'Reports', type: 'security',
    scenario: 'Report upload rejects missing file, wrong extension, non-PDF content and oversized files',
    preconditions: 'Report record exists; admin signed in.',
    steps: 'POST /admin/reports/{id}/upload with no file; file.txt; fake PDF content in .pdf; 4MB+ .pdf.',
    expected: 'All rejected with 422; no report_files row created.',
    severity: 'High',
  }, async () => {
    const before = sqlInt(`SELECT COUNT(*) FROM report_files WHERE report_id=${reportId}`);
    const noFile = await api('POST', `/admin/reports/${reportId}/upload`, { body: new FormData(), token: admin });
    expectStatus(noFile, 422, 'no file');
    const txt = await api('POST', `/admin/reports/${reportId}/upload`, { body: uploadForm(Buffer.from('hello'), 'notes.txt', 'text/plain'), token: admin });
    expectStatus(txt, 422, 'txt extension');
    expect(/pdf/i.test(txt.body?.message || ''), `txt message=${txt.body?.message}`);
    const fake = await api('POST', `/admin/reports/${reportId}/upload`, { body: uploadForm(Buffer.from('<html>not a pdf</html>'), 'fake.pdf', 'application/pdf'), token: admin });
    expectStatus(fake, 422, 'fake pdf content');
    const huge = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(5 * 1024 * 1024 + 1024, 0x20)]);
    const big = await api('POST', `/admin/reports/${reportId}/upload`, { body: uploadForm(huge, 'big.pdf', 'application/pdf'), token: admin });
    expect([413, 422].includes(big.status), `oversize status=${big.status}`);
    expect(sqlInt(`SELECT COUNT(*) FROM report_files WHERE report_id=${reportId}`) === before, 'report file row created for rejected uploads');
    return { actual: `no file=422, txt=422, fake pdf=422, oversize(>5MB)=${big.status}; report_files unchanged` };
  });

  let reportDetail;
  await tc({
    id: 'ADM-16', module: 'Reports', type: 'positive',
    scenario: 'Valid PDF report upload stores versioned file outside the public web root',
    preconditions: 'Report record pending; PDF bytes available.',
    steps: 'POST /admin/reports/{id}/upload multipart with a valid PDF.',
    expected: '200; status=uploaded; file version 1 recorded with size/mime; stored under backend/storage (not publicly served); report reset fields cleared.',
    severity: 'Critical',
  }, async () => {
    const res = await api('POST', `/admin/reports/${reportId}/upload`, { body: uploadForm(PDF_BYTES, 'qa-report.pdf'), token: admin });
    expectStatus(res, 200, 'valid upload');
    reportDetail = res.body.data;
    expect(reportDetail.status === 'uploaded', `status=${reportDetail.status}`);
    expect(reportDetail.files.length === 1 && reportDetail.files[0].version === 1, 'file version missing');
    expect(reportDetail.files[0].mime_type === 'application/pdf' && Number(reportDetail.files[0].file_size) === PDF_BYTES.length, 'file metadata mismatch');
    expect(reportDetail.files[0].original_name === 'qa-report.pdf', `original_name=${reportDetail.files[0].original_name}`);
    const storedName = reportDetail.files[0].file_name;
    expect(/^report_[a-f0-9]{32}\.pdf$/.test(storedName), `unexpected stored filename ${storedName}`);
    const sizes = sql(`SELECT COUNT(*) FROM report_files WHERE report_id=${reportId} AND file_name=${escapeSql(storedName)}`);
    expect(Number(sizes) === 1, 'file row not in DB');
    ctx.reportFiles.push({ reportId, fileName: storedName, path: join(QA_DIR, '..', '..', 'backend', 'storage', 'reports', storedName) });
    // The file must NOT be reachable through the public web server document root.
    const publicProbe = await get(`/storage/reports/${storedName}`);
    expect(publicProbe.status === 404, `report file publicly accessible (${publicProbe.status})`);
    return { actual: `200; uploaded v1 as ${storedName} (${PDF_BYTES.length} bytes, application/pdf); public probe=404`, evidence: reportDetail.files[0].original_name };
  });

  await tc({
    id: 'ADM-17', module: 'Reports', type: 'positive',
    scenario: 'Report verification succeeds once and cannot be repeated',
    preconditions: 'Report uploaded.',
    steps: 'POST /admin/reports/{id}/verify; repeat verify.',
    expected: 'First 200 verified_at set; second 409.',
    severity: 'High',
  }, async () => {
    const res = await post(`/admin/reports/${reportId}/verify`, {}, { token: admin });
    expectStatus(res, 200, 'verify');
    expect(res.body.data.status === 'verified' && res.body.data.verified_at, 'verification not recorded');
    expect(res.body.data.verified_by_name, 'verified_by name missing');
    const again = await post(`/admin/reports/${reportId}/verify`, {}, { token: admin });
    expectStatus(again, 409, 'double verify');
    return { actual: `verify=200 (verified_by=${res.body.data.verified_by_name}); repeat=409 "${again.body.message}"` };
  });

  await tc({
    id: 'ADM-18', module: 'Reports', type: 'integration',
    scenario: 'Publishing a report exposes it to the patient account with download and advances appointment to report_ready',
    preconditions: 'Report verified; patient A owns the appointment.',
    steps: 'POST publish; GET patient reports; patient download PDF; admin download; check appointment status.',
    expected: 'publish 200; appointment report_ready; patient list includes report; patient download 200 application/pdf with %PDF bytes; admin download 200; wrong patient 404.',
    severity: 'Critical',
  }, async () => {
    const res = await post(`/admin/reports/${reportId}/publish`, {}, { token: admin });
    expectStatus(res, 200, 'publish');
    expect(res.body.data.status === 'published' && res.body.data.published_at, 'publish not recorded');
    const appt = await get(`/admin/appointments/${ctx.adminAppt.id}`, { token: admin });
    expect(appt.body.data.status === 'report_ready', `appointment status=${appt.body.data.status}`);
    const patientList = await get('/patient/reports', { token: qa.p1.token });
    expectStatus(patientList, 200, 'patient reports');
    const found = patientList.body.data.find((r) => Number(r.id) === reportId);
    expect(found && found.status === 'published' && found.latest_file_name === 'qa-report.pdf', 'published report not visible to patient');
    const dl = await get(`/patient/reports/${reportId}/download`, { token: qa.p1.token });
    expectStatus(dl, 200, 'patient download');
    expect((dl.headers['content-type'] || '').includes('pdf'), `content-type=${dl.headers['content-type']}`);
    expect(dl.buffer.slice(0, 5).toString('binary') === '%PDF-', 'downloaded bytes are not PDF');
    expect((dl.headers['content-disposition'] || '').includes('qa-report.pdf'), `disposition=${dl.headers['content-disposition']}`);
    const adminDl = await get(`/admin/reports/${reportId}/download`, { token: admin });
    expectStatus(adminDl, 200, 'admin download');
    expect(adminDl.buffer.slice(0, 5).toString('binary') === '%PDF-', 'admin downloaded bytes are not PDF');
    // Another QA patient must not see or download this report.
    const otherList = await get('/patient/reports', { token: qa.p3.token });
    expect(!otherList.body.data.some((r) => Number(r.id) === reportId), 'report leaked to another patient list');
    const otherDl = await get(`/patient/reports/${reportId}/download`, { token: qa.p3.token });
    expectStatus(otherDl, 404, 'other patient download');
    ctx.adminAppt.status = 'report_ready';
    return { actual: `publish=200; appointment=report_ready; patient list+download ok (${dl.bytes} bytes PDF); admin download=${adminDl.bytes} bytes; other patient=404` };
  });

  await tc({
    id: 'ADM-19', module: 'Reports', type: 'integration',
    scenario: 'Delivering a report advances appointment to report_delivered and locks further changes',
    preconditions: 'Report published.',
    steps: 'POST deliver; repeat deliver; upload new file; cancel appointment; download again as patient.',
    expected: 'deliver 200; appointment report_delivered; repeat 409; upload 409; cancel 409; patient still downloads.',
    severity: 'High',
  }, async () => {
    const res = await post(`/admin/reports/${reportId}/deliver`, {}, { token: admin });
    expectStatus(res, 200, 'deliver');
    expect(res.body.data.status === 'delivered' && res.body.data.delivered_at, 'delivery not recorded');
    const appt = await get(`/admin/appointments/${ctx.adminAppt.id}`, { token: admin });
    expect(appt.body.data.status === 'report_delivered', `appointment status=${appt.body.data.status}`);
    const again = await post(`/admin/reports/${reportId}/deliver`, {}, { token: admin });
    expectStatus(again, 409, 'double deliver');
    const reupload = await api('POST', `/admin/reports/${reportId}/upload`, { body: uploadForm(PDF_BYTES, 'qa-report-v2.pdf'), token: admin });
    expectStatus(reupload, 409, 'upload after delivered');
    const cancel = await post(`/admin/appointments/${ctx.adminAppt.id}/cancel`, { reason: 'should fail' }, { token: admin });
    expectStatus(cancel, 409, 'cancel after delivered');
    const dl = await get(`/patient/reports/${reportId}/download`, { token: qa.p1.token });
    expectStatus(dl, 200, 'patient download after delivery');
    ctx.adminAppt.status = 'report_delivered';
    return { actual: `deliver=200; appointment=report_delivered; repeat=409; re-upload=409; cancel=409; patient download=200` };
  });

  // ---------------------------------------------------------------------
  // Collection staff scoping
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-20', module: 'RBAC', type: 'security',
    scenario: 'Collection staff can only view/update appointments and samples assigned to them',
    preconditions: 'collector1 assigned to ctx.adminAppt; another QA booking (ctx.onlineBooking) is unassigned.',
    steps: 'As collector1: GET assigned + unassigned appointment; POST status collector_on_the_way on assigned; POST report_ready on assigned; GET unassigned sample; update unassigned sample; list appointments.',
    expected: 'Assigned view 200, unassigned view 403, status transition 200, report_ready 403, unassigned sample 403, list only own.',
    severity: 'Critical',
  }, async () => {
    const mine = await get(`/admin/appointments/${ctx.adminAppt.id}`, { token: collector });
    expectStatus(mine, 200, 'collector own appointment');
    const theirs = await get(`/admin/appointments/${ctx.onlineBooking.id}`, { token: collector });
    expectStatus(theirs, 403, 'collector unassigned appointment');
    const move = await post(`/admin/appointments/${ctx.adminAppt.id}/status`, { status: 'collector_on_the_way', note: 'QA on the way' }, { token: collector });
    expectStatus(move, 200, 'collector status update');
    expect(move.body.data.status === 'collector_on_the_way', `status=${move.body.data.status}`);
    const forbidden = await post(`/admin/appointments/${ctx.adminAppt.id}/status`, { status: 'report_ready' }, { token: collector });
    expectStatus(forbidden, 403, 'collector forbidden status');
    const ownSampleId = Number(ctx.adminAppt.sample_collection.id);
    const otherSampleId = Number(ctx.onlineBooking.sample_collection.id);
    const otherSample = await get(`/admin/samples/${otherSampleId}`, { token: collector });
    expectStatus(otherSample, 403, 'collector unassigned sample detail');
    const otherSampleUpd = await post(`/admin/samples/${otherSampleId}/status`, { status: 'collected' }, { token: collector });
    expectStatus(otherSampleUpd, 403, 'collector unassigned sample update');
    const list = await get('/admin/appointments?per_page=50', { token: collector });
    expectStatus(list, 200, 'collector appointment list');
    for (const a of pageItems(list)) expect(Number(a.collection_agent_id) === staffId, `collector list leaked appointment ${a.id}`);
    const samples = await get('/admin/samples?per_page=50', { token: collector });
    expectStatus(samples, 200, 'collector samples list');
    for (const s of pageItems(samples)) expect(Number(s.staff_id) === staffId, `collector samples list leaked sample ${s.id}`);
    ctx.adminAppt.status = 'collector_on_the_way';
    return { actual: `own appt=200, other appt=403, on_the_way=200, report_ready=403, other sample detail=403/update=403, lists scoped (${pageItems(list).length} appts, ${pageItems(samples).length} samples)` };
  });

  // ---------------------------------------------------------------------
  // Payments & invoices admin
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-21', module: 'Payments', type: 'validation',
    scenario: 'Admin payment update validates input and blocks re-paying a refunded payment',
    preconditions: 'QA patient C booking with simulated payment exists.',
    steps: 'PUT /admin/payments/{id} invalid status; missing amount; refund; refund again to paid.',
    expected: 'Invalid status 422; missing amount 422; refund 200 updates payment/invoice/appointment; re-pay 409.',
    severity: 'High',
  }, async () => {
    const pay = ctx.p3Booking.payments[0];
    const id = Number(pay.id);
    const total = Number(ctx.p3Booking.total_amount);
    const invalid = await put(`/admin/payments/${id}`, { method: 'online', status: 'lost', amount: total }, { token: admin });
    expectStatus(invalid, 422, 'invalid payment status');
    const noAmount = await put(`/admin/payments/${id}`, { method: 'online', status: 'refunded' }, { token: admin });
    expectStatus(noAmount, 422, 'missing amount');
    const badMethod = await put(`/admin/payments/${id}`, { method: 'bitcoin', status: 'refunded', amount: total }, { token: admin });
    expectStatus(badMethod, 422, 'invalid method');
    const refund = await put(`/admin/payments/${id}`, { method: 'online', status: 'refunded', amount: total, reference: pay.reference, notes: 'QA refund test' }, { token: admin });
    expectStatus(refund, 200, 'refund');
    expect(refund.body.data.status === 'refunded' && refund.body.data.recorded_by_name, 'refund not saved');
    const row = sqlJson(`SELECT py.status AS p_status, a.payment_status AS a_status, i.status AS i_status FROM payments py JOIN appointments a ON a.id=py.appointment_id JOIN invoices i ON i.id=py.invoice_id WHERE py.id=${id}`)[0];
    expect(row.p_status === 'refunded' && row.a_status === 'refunded' && row.i_status === 'refunded', `DB statuses ${JSON.stringify(row)}`);
    const repay = await put(`/admin/payments/${id}`, { method: 'online', status: 'paid', amount: total, reference: pay.reference, notes: 'QA re-pay' }, { token: admin });
    expectStatus(repay, 409, 're-pay refunded');
    ctx.refundedPaymentId = id;
    return { actual: `invalid status=422, missing amount=422, bad method=422; refund=200 (payment/appointment/invoice refunded); re-pay=409 "${repay.body.message}"` };
  });

  await tc({
    id: 'ADM-22', module: 'Payments', type: 'positive',
    scenario: 'Admin payments list filters by method/status/reference and invoices list/detail include payment data',
    preconditions: 'Simulated and refunded QA payments exist.',
    steps: 'GET /admin/payments filters; GET /admin/invoices; GET /admin/invoices/{id}.',
    expected: 'Filters return only matching rows; invoice detail has items and payments with labels; ref search matches SIM reference.',
    severity: 'High',
  }, async () => {
    const refunded = await get('/admin/payments?status=refunded&per_page=50', { token: admin });
    expectStatus(refunded, 200, 'refunded list');
    expect(pageItems(refunded).some((p) => Number(p.id) === ctx.refundedPaymentId), 'refunded payment missing from filter');
    for (const p of pageItems(refunded)) expect(p.status === 'refunded', `leaked status ${p.status}`);
    const card = await get('/admin/payments?method=card&status=paid&per_page=50', { token: admin });
    expectStatus(card, 200, 'card paid list');
    expect(pageItems(card).some((p) => p.reference === ctx.cardBooking.payments[0].reference), 'seeded card payment missing');
    for (const p of pageItems(card)) expect(p.method === 'card' && p.status === 'paid', 'method filter mismatch');
    const search = await get(`/admin/payments?search=${encodeURIComponent(ctx.codBooking.payments[0].reference)}`, { token: admin });
    expect(pageItems(search).length === 1 && pageItems(search)[0].reference === ctx.codBooking.payments[0].reference, 'reference search mismatch');
    const invList = await get(`/admin/invoices?search=${encodeURIComponent(ctx.codBooking.invoice.invoice_number)}`, { token: admin });
    expectStatus(invList, 200, 'invoice list');
    expect(pageItems(invList).some((i) => i.invoice_number === ctx.codBooking.invoice.invoice_number), 'invoice missing from list');
    const inv = await get(`/admin/invoices/${ctx.codBooking.invoice.id}`, { token: admin });
    expectStatus(inv, 200, 'invoice detail');
    const d = inv.body.data;
    expect(d.items.length >= 1 && d.payments.length === 1, 'invoice detail items/payments missing');
    expect(d.payments[0].status === 'paid' && d.payments[0].method_label && String(d.payments[0].reference).startsWith('SIM-'), 'invoice payment details mismatch');
    expect(d.status_label && d.appointment_status_label, 'invoice labels missing');
    const missing = await get('/admin/invoices/99999999', { token: admin });
    expectStatus(missing, 404, 'missing invoice');
    return { actual: `refunded=${pageItems(refunded).length}, card+paid=${pageItems(card).length}, ref search=1; invoice ${d.invoice_number} items=${d.items.length} payments=${d.payments.length}` };
  });

  // ---------------------------------------------------------------------
  // Catalogue: categories, tests, packages, time slots, blocked dates
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-23', module: 'Tests', type: 'positive+validation',
    scenario: 'Category and test CRUD with pricing calculation, margin guard, duplicate code guard and public visibility',
    preconditions: 'Super admin signed in.',
    steps: 'Create QA category (duplicate rejected); create test net=100 markup=50 -> price 150; low-margin markup=10 rejected; duplicate code rejected; category delete blocked while test exists; update test price to 180; deactivate hides from public; delete test then category.',
    expected: 'All guards return 422/409; price calculations 150/180; public list hides inactive; deletes soft-delete.',
    severity: 'Critical',
  }, async () => {
    const cat = await post('/admin/categories', { name: `QA Category ${RUN_ID}`, description: 'QA category', status: 'active', sort_order: 999 }, { token: admin });
    expectStatus(cat, 201, 'create category');
    const catId = Number(cat.body.data.id);
    created.categories.push(catId);
    const dupCat = await post('/admin/categories', { name: `QA Category ${RUN_ID}` }, { token: admin });
    expectStatus(dupCat, 422, 'duplicate category');

    const code = `QAT${RUN_ID.replace(/[^A-Z0-9]/g, '').slice(-8)}`;
    const createBody = (over = {}) => ({
      category_id: catId, code, name: `QA Test ${RUN_ID}`, description: 'QA test description',
      sample_type: 'Blood', preparation_instructions: 'No special preparation', report_turnaround_hours: 24,
      net_amount: 100, markup_percent: 50, home_collection_available: 1, is_popular: 0, status: 'active', ...over,
    });
    const lowMargin = await post('/admin/tests', createBody({ net_amount: 100, markup_percent: 10 }), { token: admin });
    expectStatus(lowMargin, 422, 'below-minimum-margin test');
    const invalidTest = await post('/admin/tests', createBody({ code: 'bad code!', net_amount: 100, markup_percent: 50 }), { token: admin });
    expectStatus(invalidTest, 422, 'invalid code');
    const testRes = await post('/admin/tests', createBody(), { token: admin });
    expectStatus(testRes, 201, 'create test');
    const test = testRes.body.data;
    const testId = Number(test.id);
    created.tests.push(testId);
    expect(Number(test.price) === 150, `computed price=${test.price}, expected 150`);
    const dupCode = await post('/admin/tests', createBody({ name: 'QA Duplicate Code Test' }), { token: admin });
    expectStatus(dupCode, 422, 'duplicate code');
    const catDelBlocked = await del(`/admin/categories/${catId}`, { token: admin });
    expectStatus(catDelBlocked, 409, 'delete category with tests');

    const publicVisible = await get(`/public/tests?search=${encodeURIComponent(code)}`);
    expect(pageItems(publicVisible).some((t) => Number(t.id) === testId), 'new active test not public');

    const upd = await put(`/admin/tests/${testId}`, { net_amount: 120, markup_percent: 50, name: `QA Test Updated ${RUN_ID}` }, { token: admin });
    expectStatus(upd, 200, 'update test');
    expect(Number(upd.body.data.price) === 180, `updated price=${upd.body.data.price}, expected 180`);
    expect(upd.body.data.name === `QA Test Updated ${RUN_ID}`, 'name not updated');

    const deactivate = await put(`/admin/tests/${testId}`, { status: 'inactive' }, { token: admin });
    expectStatus(deactivate, 200, 'deactivate test');
    const publicHidden = await get(`/public/tests?search=${encodeURIComponent(code)}`);
    expect(!pageItems(publicHidden).some((t) => Number(t.id) === testId), 'inactive test still public');
    const adminList = await get(`/admin/tests?search=${encodeURIComponent(code)}`, { token: admin });
    expectStatus(adminList, 200, 'admin test search');
    const adminRows = pageItems(adminList);
    expect(adminRows.some((t) => Number(t.id) === testId), 'inactive test missing from admin list');
    expect(adminRows.find((t) => Number(t.id) === testId).pricing_status, 'pricing status missing in admin list');
    ctx.qaTest = { id: testId, categoryId: catId, code };
    return { actual: `category ${catId} created (dup=422); test ${testId} price 150 (low margin=422, dup=422, bad code=422); cat delete w/ tests=409; updated price=180; inactive hidden from public; admin list ok` };
  });

  await tc({
    id: 'ADM-24', module: 'Packages', type: 'positive',
    scenario: 'Package CRUD links tests, exposes on public API, blocks test deletion while in package',
    preconditions: 'QA test exists (inactive).',
    steps: 'Create package with QA test; public package detail; delete test while in package -> 409; update package; delete package; delete test; delete category.',
    expected: 'Create 201; public detail has item; test delete 409; update 200; deletes 200 and soft-delete rows set.',
    severity: 'High',
  }, async () => {
    const testId = ctx.qaTest.id;
    const activateTest = await put(`/admin/tests/${testId}`, { status: 'active' }, { token: admin });
    expectStatus(activateTest, 200, 'activate catalogue test for active package');
    const wrongPrice = await post('/admin/packages', {
      name: `QA Wrong Price ${RUN_ID}`, price: 499, report_turnaround_hours: 36,
      home_collection_available: 1, is_popular: 0, status: 'active', test_ids: [testId],
    }, { token: admin });
    expectStatus(wrongPrice, 422, 'reject package price that does not match markup formula');
    expect(wrongPrice.body.errors?.price, 'formula validation should be returned on price field');
    const pkg = await post('/admin/packages', {
      name: `QA Package ${RUN_ID}`, description: 'QA package', price: 162, report_turnaround_hours: 36,
      home_collection_available: 1, is_popular: 0, status: 'active', test_ids: [testId],
    }, { token: admin });
    expectStatus(pkg, 201, 'create package');
    const pkgId = Number(pkg.body.data.id);
    created.packages.push(pkgId);
    expect(Number(pkg.body.data.price) === 162, 'package price should be test price 180 × 0.90 (10% off)');
    const activePricedTests = pageItems(await get('/admin/tests?per_page=100', { token: admin }))
      .filter((test) => test.status === 'active' && Number(test.price) > 0);
    const additionalTest = activePricedTests.find((test) => Number(test.id) !== testId);
    if (additionalTest) {
      const combinedIds = [testId, Number(additionalTest.id)];
      const combinedPrice = Math.round((180 + Number(additionalTest.price)) * 0.90 * 100) / 100;
      const combined = await post('/admin/packages', {
        name: `QA Combined Formula ${RUN_ID}`, price: combinedPrice, report_turnaround_hours: 36,
        home_collection_available: 0, is_popular: 0, status: 'active', test_ids: combinedIds,
      }, { token: admin });
      expectStatus(combined, 201, 'calculate package price from multiple included tests');
      expect(Number(combined.body.data.price) === combinedPrice, 'combined package formula mismatch');
      expectStatus(await del(`/admin/packages/${combined.body.data.id}`, { token: admin }), 200, 'clean up combined formula package');
    }
    const pub = await get(`/public/packages/${pkgId}`);
    expectStatus(pub, 200, 'public package detail');
    expect(pub.body.data.items.length === 1 && Number(pub.body.data.items[0].test_id ?? pub.body.data.items[0].id) === testId, `package items=${JSON.stringify(pub.body.data.items)}`);
    const delBlocked = await del(`/admin/tests/${testId}`, { token: admin });
    expectStatus(delBlocked, 409, 'delete test in package');
    const wrongUpdate = await put(`/admin/packages/${pkgId}`, { name: `QA Package Bad Price ${RUN_ID}`, price: 549.5 }, { token: admin });
    expectStatus(wrongUpdate, 422, 'reject incorrect package price update');
    const upd = await put(`/admin/packages/${pkgId}`, { name: `QA Package Updated ${RUN_ID}`, price: 162 }, { token: admin });
    expectStatus(upd, 200, 'update package');
    expect(upd.body.data.name === `QA Package Updated ${RUN_ID}`, 'package name not updated');
    const partialUpdate = await put(`/admin/packages/${pkgId}`, { description: 'Formula retained on partial update.' }, { token: admin });
    expectStatus(partialUpdate, 200, 'partial package metadata update');
    expect(Number(partialUpdate.body.data.price) === 162, 'partial update should preserve/recalculate formula price');
    const delPkg = await del(`/admin/packages/${pkgId}`, { token: admin });
    expectStatus(delPkg, 200, 'delete package');
    expect(sqlInt(`SELECT COUNT(*) FROM test_packages WHERE id=${pkgId} AND deleted_at IS NOT NULL`) === 1, 'package not soft deleted');
    const pubGone = await get(`/public/packages/${pkgId}`);
    expectStatus(pubGone, 404, 'deleted package still public');
    const delTest = await del(`/admin/tests/${testId}`, { token: admin });
    expectStatus(delTest, 200, 'delete test after package removed');
    expect(sqlInt(`SELECT COUNT(*) FROM tests WHERE id=${testId} AND deleted_at IS NOT NULL`) === 1, 'test not soft deleted');
    const delCat = await del(`/admin/categories/${ctx.qaTest.categoryId}`, { token: admin });
    expectStatus(delCat, 200, 'delete category after test removed');
    return { actual: `formula mismatch create/update=422; package ${pkgId} price=180×0.90=162; public item; delete guards and cleanup passed` };
  });

  await tc({
    id: 'ADM-24A', module: 'Packages', type: 'security/regression',
    scenario: 'Unpriced draft package is hidden from public APIs until explicitly activated',
    preconditions: 'QA test exists; package-draft schema migration is applied in the isolated QA database.',
    steps: 'Create a draft package without price or turnaround; confirm admin fields are NULL and public detail returns 404; activate with approved price and turnaround; confirm public detail returns 200; clean up.',
    expected: 'Draft create=201 with null price/turnaround; public detail=404; explicit activation=200; public detail=200.',
    severity: 'High',
  }, async () => {
    const availableTests = pageItems(await get('/admin/tests?per_page=100', { token: admin }));
    const pricedTest = availableTests.find((test) => test.status === 'active' && Number(test.price) > 0);
    expect(pricedTest, 'an active priced test is required for package activation formula test');
    const testId = Number(pricedTest.id);
    const expectedPrice = Math.round(Number(pricedTest.price) * 0.90 * 100) / 100;
    const draft = await post('/admin/packages', {
      name: `QA Draft Package ${RUN_ID}`, description: 'Internal QA draft only.',
      price: null, report_turnaround_hours: null,
      home_collection_available: 0, is_popular: 0, status: 'draft', test_ids: [testId],
    }, { token: admin });
    expectStatus(draft, 201, 'create unpriced draft package');
    const packageId = Number(draft.body.data.id);
    created.packages.push(packageId);
    expect(draft.body.data.price == null && draft.body.data.report_turnaround_hours == null, 'draft values should remain unset');
    expectStatus(await get(`/public/packages/${packageId}`), 404, 'draft must not be public');
    const publicList = await get('/public/packages');
    expectStatus(publicList, 200, 'public package list');
    expect(!publicList.body.data.some((item) => Number(item.id) === packageId), 'draft appeared in public package list');
    const rejectedActivation = await put(`/admin/packages/${packageId}`, {
      status: 'active', price: null, report_turnaround_hours: 48,
    }, { token: admin });
    expectStatus(rejectedActivation, 422, 'unpriced draft must not activate');
    const zeroPriceActivation = await put(`/admin/packages/${packageId}`, {
      status: 'active', price: 0, report_turnaround_hours: 48,
    }, { token: admin });
    expectStatus(zeroPriceActivation, 422, 'zero must not stand in for an unpriced draft');
    const activated = await put(`/admin/packages/${packageId}`, {
      status: 'active', price: expectedPrice, report_turnaround_hours: 48,
    }, { token: admin });
    expectStatus(activated, 200, 'activate draft with explicit terms');
    expect(Number(activated.body.data.price) === expectedPrice, 'activation did not use included-test price × 0.90 (10% off)');
    expectStatus(await get(`/public/packages/${packageId}`), 200, 'activated package should be public');
    expectStatus(await del(`/admin/packages/${packageId}`, { token: admin }), 200, 'clean up draft package');
    return { actual: `draft ${packageId} had null price/turnaround and public 404; after explicit activation public 200; cleaned up` };
  });

  await tc({
    id: 'ADM-25', module: 'Catalogue', type: 'validation',
    scenario: 'Time slot CRUD validates time range and unique label',
    preconditions: 'Super admin signed in.',
    steps: 'POST slot with end<start; create QA slot; duplicate label; update; delete.',
    expected: 'Invalid range 422; create 201; duplicate 422; update 200; delete 200 (soft).',
    severity: 'Medium',
  }, async () => {
    const bad = await post('/admin/time-slots', { label: `QA Bad Slot ${RUN_ID}`, start_time: '10:00', end_time: '09:00', max_appointments: 5 }, { token: admin });
    expectStatus(bad, 422, 'end before start');
    const label = `QA Slot ADM ${RUN_ID}`;
    const ok = await post('/admin/time-slots', { label, start_time: '22:00', end_time: '22:30', max_appointments: 3, status: 'active', sort_order: 998 }, { token: admin });
    expectStatus(ok, 201, 'create slot');
    const id = Number(ok.body.data.id);
    created.slots.push({ id, label });
    const dup = await post('/admin/time-slots', { label, start_time: '22:30', end_time: '23:00', max_appointments: 3 }, { token: admin });
    expectStatus(dup, 422, 'duplicate label');
    const upd = await put(`/admin/time-slots/${id}`, { max_appointments: 4, status: 'inactive' }, { token: admin });
    expectStatus(upd, 200, 'update slot');
    expect(Number(upd.body.data.max_appointments) === 4 && upd.body.data.status === 'inactive', 'slot update not applied');
    const inactiveSlot = await get(`/public/time-slots?date=${istDate(5)}`);
    expect(!inactiveSlot.body.data.slots.some((s) => Number(s.id) === id), 'inactive slot still offered publicly');
    const rm = await del(`/admin/time-slots/${id}`, { token: admin });
    expectStatus(rm, 200, 'delete slot');
    expect(sqlInt(`SELECT COUNT(*) FROM time_slots WHERE id=${id} AND deleted_at IS NOT NULL`) === 1, 'slot not soft deleted');
    return { actual: `bad range=422, create=201, dup=422, update=200, delete=200` };
  });

  await tc({
    id: 'ADM-26', module: 'Settings', type: 'validation',
    scenario: 'Blocked dates reject past dates and duplicates, support list and delete',
    preconditions: 'Super admin signed in.',
    steps: 'POST past date; POST future date twice; GET list; DELETE.',
    expected: 'Past=422; first=201; duplicate=422; list contains; delete=200.',
    severity: 'Medium',
  }, async () => {
    const past = await post('/admin/blocked-dates', { blocked_date: istDate(-2), reason: 'past' }, { token: admin });
    expectStatus(past, 422, 'past blocked date');
    const date = istDate(14);
    const ok = await post('/admin/blocked-dates', { blocked_date: date, reason: 'QA blocked date' }, { token: admin });
    expectStatus(ok, 201, 'blocked date create');
    const id = Number(ok.body.data.id);
    created.blockedDates.push(id);
    const dup = await post('/admin/blocked-dates', { blocked_date: date, reason: 'dup' }, { token: admin });
    expectStatus(dup, 422, 'duplicate blocked date');
    const list = await get('/admin/blocked-dates', { token: admin });
    expectStatus(list, 200, 'blocked dates list');
    expect(list.body.data.some((b) => Number(b.id) === id), 'blocked date missing in list');
    const blockedSlots = await get(`/public/time-slots?date=${date}`);
    expectStatus(blockedSlots, 200, 'slots on blocked date');
    expect(blockedSlots.body.data.is_blocked === true || blockedSlots.body.data.blocked === true || /blocked|unavailable/i.test(JSON.stringify(blockedSlots.body.data)), 'blocked date not flagged in time-slots');
    const rm = await del(`/admin/blocked-dates/${id}`, { token: admin });
    expectStatus(rm, 200, 'delete blocked date');
    const after = await get('/admin/blocked-dates', { token: admin });
    expect(!after.body.data.some((b) => Number(b.id) === id), 'blocked date still listed');
    return { actual: `past=422, create=201 (${date}), dup=422, list ok, delete=200` };
  });

  await tc({
    id: 'ADM-27', module: 'Settings', type: 'positive+validation',
    scenario: 'Settings update validates values, persists changes to public meta and restores defaults',
    preconditions: 'Super admin signed in.',
    steps: 'GET settings; PUT invalid capacity/email; PUT charge=25; GET public meta; restore charge=0.',
    expected: 'Invalid -> 422; valid update 200; public meta shows 25; restore 200 and public shows 0.',
    severity: 'High',
  }, async () => {
    const before = await get('/admin/settings', { token: admin });
    expectStatus(before, 200, 'get settings');
    expect(before.body.data.lab_name, 'lab_name missing');
    const origCharge = Number(before.body.data.home_collection_charge ?? 0);
    const badCap = await put('/admin/settings', { daily_capacity: 0 }, { token: admin });
    expectStatus(badCap, 422, 'capacity 0');
    expect(badCap.body?.errors?.daily_capacity, 'daily_capacity error missing');
    const badEmail = await put('/admin/settings', { lab_email: 'not-an-email' }, { token: admin });
    expectStatus(badEmail, 422, 'bad email');
    expect(badEmail.body?.errors?.lab_email, 'lab_email error missing');
    const upd = await put('/admin/settings', { home_collection_charge: 25 }, { token: admin });
    expectStatus(upd, 200, 'update charge');
    expect(Number(upd.body.data.home_collection_charge) === 25, `saved charge=${upd.body.data.home_collection_charge}`);
    const meta = await get('/public/meta');
    expect(Number(meta.body.data.settings.home_collection_charge) === 25, `public charge=${meta.body.data.settings.home_collection_charge}`);
    const restore = await put('/admin/settings', { home_collection_charge: origCharge }, { token: admin });
    expectStatus(restore, 200, 'restore charge');
    const metaAfter = await get('/public/meta');
    expect(Number(metaAfter.body.data.settings.home_collection_charge) === origCharge, 'charge not restored');
    return { actual: `capacity=0 -> 422; email=invalid -> 422; charge=25 persisted & public; restored to ${origCharge}` };
  });

  await tc({
    id: 'ADM-28', module: 'FAQs', type: 'positive+validation',
    scenario: 'FAQ CRUD validates input and drives public FAQ visibility',
    preconditions: 'Super admin signed in.',
    steps: 'POST invalid FAQ; create; public list; update; delete; public list again.',
    expected: 'Invalid 422; create 201; public includes; update 200; delete 200; public excludes.',
    severity: 'Medium',
  }, async () => {
    const invalid = await post('/admin/faqs', { question: 'QA only question without answer' }, { token: admin });
    expectStatus(invalid, 422, 'invalid faq');
    const q = `QA FAQ ${RUN_ID}?`;
    const create = await post('/admin/faqs', { question: q, answer: 'Automated QA answer for verification.', category: 'QA', sort_order: 999, status: 'active' }, { token: admin });
    expectStatus(create, 201, 'create faq');
    const id = Number(create.body.data.id);
    created.faqs.push(id);
    const pub1 = await get('/public/faqs');
    expect(pub1.body.data.some((f) => Number(f.id) === id), 'new FAQ not public');
    const upd = await put(`/admin/faqs/${id}`, { answer: 'Updated QA answer.' }, { token: admin });
    expectStatus(upd, 200, 'update faq');
    expect(upd.body.data.answer === 'Updated QA answer.', 'faq answer not updated');
    const rm = await del(`/admin/faqs/${id}`, { token: admin });
    expectStatus(rm, 200, 'delete faq');
    const pub2 = await get('/public/faqs');
    expect(!pub2.body.data.some((f) => Number(f.id) === id), 'deleted FAQ still public');
    expect(sqlInt(`SELECT COUNT(*) FROM faqs WHERE id=${id} AND deleted_at IS NOT NULL`) === 1, 'faq not soft deleted');
    return { actual: `invalid=422, create=201 (id ${id}), public visible, update=200, delete=200 & public hidden` };
  });

  await tc({
    id: 'ADM-29', module: 'Contact', type: 'positive+validation',
    scenario: 'Contact messages list, filter, status update and validation',
    preconditions: 'A QA contact message exists from the public suite.',
    steps: 'GET /admin/contact-messages; filter status=new; PUT invalid status; PUT read; PUT resolved; PUT unknown id.',
    expected: 'List contains message; invalid 422; read 200; resolved 200; unknown 404.',
    severity: 'Medium',
  }, async () => {
    let msgId = ctx.created.contactMessages[0];
    if (!msgId) {
      const create = await post('/public/contact', { name: 'QA Contact', email: 'qa.contact@example.test', subject: `QA ${RUN_ID}`, message: 'QA contact message created for admin suite.' });
      expectStatus(create, 201, 'seed contact message');
      msgId = Number(create.body.data.id);
      ctx.created.contactMessages.push(msgId);
    }
    const list = await get('/admin/contact-messages?status=new&per_page=50', { token: admin });
    expectStatus(list, 200, 'contact list');
    expect(pageItems(list).some((m) => Number(m.id) === msgId), 'QA message not listed');
    for (const m of pageItems(list)) expect(m.status === 'new', `filter leaked status=${m.status}`);
    const bad = await put(`/admin/contact-messages/${msgId}`, { status: 'archived' }, { token: admin });
    expectStatus(bad, 422, 'invalid message status');
    const read = await put(`/admin/contact-messages/${msgId}`, { status: 'read' }, { token: admin });
    expectStatus(read, 200, 'mark read');
    expect(read.body.data.status === 'read', 'status not updated');
    const resolved = await put(`/admin/contact-messages/${msgId}`, { status: 'resolved' }, { token: admin });
    expectStatus(resolved, 200, 'mark resolved');
    const unknown = await put('/admin/contact-messages/99999999', { status: 'read' }, { token: admin });
    expectStatus(unknown, 404, 'unknown message');
    return { actual: `list ok; invalid=422; read=200; resolved=200; unknown=404` };
  });

  // ---------------------------------------------------------------------
  // CRM
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-30', module: 'CRM', type: 'integration',
    scenario: 'CRM lead lifecycle: create, validate, update, activity scheduling/completion, convert to patient, delete',
    preconditions: 'Super admin (or CRM role) signed in.',
    steps: 'GET meta/summary; POST invalid lead; create lead; update; add activity without due_at (422) and with due_at; complete twice; convert to patient; delete lead; list activities.',
    expected: 'Invalid 422; lead created; open activity requires due date; completion 200 then 422; conversion creates patient and links; delete soft-deletes; activities list works.',
    severity: 'High',
  }, async () => {
    const meta = await get('/admin/crm/meta', { token: crm });
    expectStatus(meta, 200, 'crm meta');
    expect(meta.body.data.lead_statuses.length >= 5 && meta.body.data.lead_sources.length >= 5, 'meta lists missing');
    const summary = await get('/admin/crm/summary', { token: crm });
    expectStatus(summary, 200, 'crm summary');
    const invalid = await post('/admin/crm/leads', { full_name: 'QA No Contact', source: 'website', status: 'new', priority: 'medium' }, { token: crm });
    expectStatus(invalid, 422, 'lead without mobile/email');
    const mobile = `96${Math.floor(10000000 + Math.random() * 89999999)}`;
    const email = `qa.${RUN_ID.toLowerCase()}.lead${Math.floor(Math.random() * 9000)}@example.test`;
    const create = await post('/admin/crm/leads', {
      full_name: `QA Lead ${RUN_ID}`, mobile, email, city: 'Pune', source: 'website', status: 'new', priority: 'high',
      interest_notes: 'QA lead created by automated test', estimated_value: 1500,
    }, { token: crm });
    expectStatus(create, 201, 'create lead');
    const lead = create.body.data;
    const leadId = Number(lead.id);
    created.leads.push(leadId);
    expect(lead.lead_ref && lead.status === 'new', 'lead ref/status missing');
    const upd = await put(`/admin/crm/leads/${leadId}`, { status: 'contacted', priority: 'medium', interest_notes: 'Updated QA notes' }, { token: crm });
    expectStatus(upd, 200, 'update lead');
    expect(upd.body.data.status === 'contacted' && upd.body.data.priority === 'medium', 'lead update not applied');
    const actNoDue = await post(`/admin/crm/leads/${leadId}/activities`, { type: 'call', subject: 'QA follow up call' }, { token: crm });
    expectStatus(actNoDue, 422, 'activity without due_at');
    expect(actNoDue.body?.errors?.due_at, 'due_at error missing');
    const due = new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 16).replace('T', ' ');
    const act = await post(`/admin/crm/leads/${leadId}/activities`, { type: 'call', subject: 'QA follow up call', notes: 'Call the lead', due_at: due }, { token: crm });
    expectStatus(act, 200, 'create activity');
    const acts = act.body.data.activities || [];
    const actId = Number(acts[0]?.id);
    expect(actId > 0 && acts[0].due_at, 'activity missing from lead detail');
    created.activities.push(actId);
    const complete = await post(`/admin/crm/activities/${actId}/complete`, { outcome: 'Connected, interested' }, { token: crm });
    expectStatus(complete, 200, 'complete activity');
    expect(complete.body.data.completed_at, 'completed_at missing');
    const completeAgain = await post(`/admin/crm/activities/${actId}/complete`, {}, { token: crm });
    expectStatus(completeAgain, 422, 'complete activity twice');
    const actList = await get(`/admin/crm/activities?view=completed&per_page=50&search=${encodeURIComponent('QA follow up call')}`, { token: crm });
    expectStatus(actList, 200, 'activities list');
    expect(pageItems(actList).some((a) => Number(a.id) === actId), 'activity missing from activities list');
    const convert = await post(`/admin/crm/leads/${leadId}/convert`, {}, { token: crm });
    expectStatus(convert, 200, 'convert lead');
    expect(convert.body.data.status === 'converted', `lead status=${convert.body.data.status}`);
    expect(convert.body.data.patient_id > 0, 'patient not linked on conversion');
    expect(sqlInt(`SELECT COUNT(*) FROM patients WHERE id=${Number(convert.body.data.patient_id)} AND mobile=${escapeSql(mobile)}`) === 1, 'converted patient missing');
    created.patients.push({ id: Number(convert.body.data.patient_id), email });
    const rmAct = await del(`/admin/crm/activities/${actId}`, { token: crm });
    expectStatus(rmAct, 200, 'delete activity');
    const rmLead = await del(`/admin/crm/leads/${leadId}`, { token: crm });
    expectStatus(rmLead, 200, 'delete lead');
    expect(sqlInt(`SELECT COUNT(*) FROM crm_leads WHERE id=${leadId} AND deleted_at IS NOT NULL`) === 1, 'lead not soft deleted');
    const gone = await get(`/admin/crm/leads/${leadId}`, { token: crm });
    expectStatus(gone, 404, 'deleted lead detail');
    return { actual: `meta/summary ok; lead ${lead.lead_ref} created/updated; open activity no due=422; activity=${actId} created+completed (repeat=422); converted -> patient ${convert.body.data.patient_id}; lead+activity deleted` };
  });

  // ---------------------------------------------------------------------
  // Patients (admin)
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-31', module: 'Patients', type: 'positive+validation',
    scenario: 'Admin patient create, validate, list, view and update',
    preconditions: 'Super admin signed in.',
    steps: 'POST invalid patient; POST valid QA patient; list search; GET detail; PUT update; GET unknown.',
    expected: 'Invalid 422; create 201; list finds; detail/update 200; unknown 404.',
    severity: 'Medium',
  }, async () => {
    const invalid = await post('/admin/patients', { full_name: 'QA Bad Patient', mobile: 'abc' }, { token: admin });
    expectStatus(invalid, 422, 'invalid patient');
    const mobile = `95${Math.floor(10000000 + Math.random() * 89999999)}`;
    const email = `qa.${RUN_ID.toLowerCase()}.padmin${Math.floor(Math.random() * 9000)}@example.test`;
    const create = await post('/admin/patients', { full_name: `QA Admin Patient Rec ${RUN_ID}`, mobile, email, gender: 'male', city: 'Pune', state: 'Maharashtra', pincode: '411001' }, { token: admin });
    expectStatus(create, 201, 'create patient');
    const id = Number(create.body.data.id);
    created.patients.push({ id, email });
    const list = await get(`/admin/patients?search=${encodeURIComponent(email)}`, { token: admin });
    expectStatus(list, 200, 'patients list');
    expect(pageItems(list).some((p) => Number(p.id) === id), 'created patient missing from list');
    const show = await get(`/admin/patients/${id}`, { token: admin });
    expectStatus(show, 200, 'patient detail');
    expect(show.body.data.appointments !== undefined || show.body.data.patient?.id === id || Number(show.body.data.id) === id, 'patient detail shape missing');
    const upd = await put(`/admin/patients/${id}`, { full_name: `QA Admin Patient Updated ${RUN_ID}`, city: 'Mumbai' }, { token: admin });
    expectStatus(upd, 200, 'update patient');
    expect(upd.body.data.full_name === `QA Admin Patient Updated ${RUN_ID}` && upd.body.data.city === 'Mumbai', 'patient update not applied');
    const missing = await get('/admin/patients/99999999', { token: admin });
    expectStatus(missing, 404, 'unknown patient');
    return { actual: `invalid=422, create=201 (id ${id}), list/detail ok, update=200, unknown=404` };
  });

  // ---------------------------------------------------------------------
  // Users & roles
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-32', module: 'Users', type: 'integration',
    scenario: 'Staff user lifecycle: roles list, create, login, reset password (token revoked), update, delete, self-delete guard',
    preconditions: 'Super admin signed in.',
    steps: 'GET roles; create CRM staff; login; reset password; old token 401; login new password; update; delete; deleted login fails; self-delete 409; duplicate email 422.',
    expected: 'All steps behave per rules; password never returned in responses.',
    severity: 'Critical',
  }, async () => {
    const roles = await get('/admin/roles', { token: admin });
    expectStatus(roles, 200, 'roles');
    expect(roles.body.data.length >= 6, `roles=${roles.body.data.length}`);
    const crmRole = roles.body.data.find((r) => r.name === 'crm');
    expect(crmRole && crmRole.permissions.length > 0, 'crm role/permissions missing');
    const email = `qa.${RUN_ID.toLowerCase()}.staff${Math.floor(Math.random() * 9000)}@example.test`;
    const password = 'QaStaff@12345';
    const create = await post('/admin/users', { name: `QA Staff ${RUN_ID}`, email, phone: '9876500030', password, password_confirmation: password, role_id: crmRole.id, status: 'active' }, { token: admin });
    expectStatus(create, 201, 'create staff');
    const u = create.body.data;
    expect(!/password/i.test(JSON.stringify(u)), 'password field leaked');
    const id = Number(u.id);
    created.users.push({ id, email });
    const dup = await post('/admin/users', { name: 'QA Dup', email, phone: '9876500031', password, password_confirmation: password, role_id: crmRole.id }, { token: admin });
    expectStatus(dup, 422, 'duplicate staff email');
    const login1 = await post('/auth/login', { email, password });
    expectStatus(login1, 200, 'staff login');
    const token1 = login1.body.data.token;
    expect(login1.body.data.user.role_name === 'crm', 'staff role mismatch');
    const newPassword = 'QaStaffNew@12345';
    const reset = await post(`/admin/users/${id}/reset-password`, { password: newPassword, password_confirmation: newPassword }, { token: admin });
    expectStatus(reset, 200, 'reset password');
    const oldToken = await get('/auth/me', { token: token1 });
    expectStatus(oldToken, 401, 'old token after reset');
    const oldLogin = await post('/auth/login', { email, password });
    expectStatus(oldLogin, 401, 'old password login');
    const login2 = await post('/auth/login', { email, password: newPassword });
    expectStatus(login2, 200, 'new password login');
    const token2 = login2.body.data.token;
    const upd = await put(`/admin/users/${id}`, { name: `QA Staff Updated ${RUN_ID}`, status: 'active' }, { token: admin });
    expectStatus(upd, 200, 'update staff');
    expect(upd.body.data.name === `QA Staff Updated ${RUN_ID}`, 'staff name not updated');
    const selfDelete = await del(`/admin/users/${Number(ctx.users.superadmin.id)}`, { token: admin });
    expectStatus(selfDelete, 409, 'self delete guard');
    const rm = await del(`/admin/users/${id}`, { token: admin });
    expectStatus(rm, 200, 'delete staff');
    expect(sqlInt(`SELECT COUNT(*) FROM users WHERE id=${id} AND deleted_at IS NOT NULL AND status='inactive'`) === 1, 'staff not soft deleted');
    const afterDelete = await get('/auth/me', { token: token2 });
    expectStatus(afterDelete, 401, 'deleted user token');
    const delLogin = await post('/auth/login', { email, password: newPassword });
    expect([401, 403].includes(delLogin.status), `deleted user login=${delLogin.status}`);
    return { actual: `roles=${roles.body.data.length}; staff ${id} created+logged in; reset revoked old token (401); new password login=200; update=200; self-delete=409; delete=200; post-delete login=${delLogin.status}` };
  });

  // ---------------------------------------------------------------------
  // Audit logs
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-33', module: 'Audit', type: 'positive',
    scenario: 'Audit logs capture appointment/payment actions, support action filter and are restricted to audit.view',
    preconditions: 'Super admin signed in; QA actions executed; CRM role lacks audit.view.',
    steps: 'GET /admin/audit-logs?action=payment; GET action=appointment; GET as CRM user; GET without token.',
    expected: '200 with parsed metadata; payment update & appointment created entries present; CRM 403; anonymous 401.',
    severity: 'High',
  }, async () => {
    const payLogs = await get('/admin/audit-logs?action=payment&per_page=50', { token: admin });
    expectStatus(payLogs, 200, 'audit logs payment');
    const payRows = pageItems(payLogs);
    expect(payRows.length > 0, 'no payment audit logs');
    const payIds = payRows.map((i) => Number(i.entity_id));
    expect(payIds.includes(ctx.refundedPaymentId), 'payment.status_updated for refund missing');
    expect(payRows.some((i) => i.metadata && typeof i.metadata === 'object'), 'metadata not decoded');
    const apptLogs = await get('/admin/audit-logs?action=appointment.created&per_page=50', { token: admin });
    expectStatus(apptLogs, 200, 'audit logs appointment.created');
    const createdLog = pageItems(apptLogs).find((i) => Number(i.entity_id) === Number(ctx.adminAppt.id));
    expect(createdLog, 'appointment.created audit entry for admin booking missing');
    expect(createdLog.metadata && createdLog.metadata.payment_simulated === true && createdLog.metadata.payment_status === 'paid', `simulation audit metadata missing: ${JSON.stringify(createdLog.metadata)}`);
    const forbidden = await get('/admin/audit-logs', { token: crm });
    expectStatus(forbidden, 403, 'crm audit logs');
    const anon = await get('/admin/audit-logs');
    expectStatus(anon, 401, 'anonymous audit logs');
    return { actual: `payment logs=${pageItems(payLogs).length} (refund present), appointment.created metadata payment_simulated=true, crm=403, anon=401` };
  });

  // ---------------------------------------------------------------------
  // Role permissions across admin modules
  // ---------------------------------------------------------------------
  await tc({
    id: 'ADM-34', module: 'RBAC', type: 'security',
    scenario: 'Role permission boundaries across admin modules (technician, CRM, lab admin)',
    preconditions: 'Seeded staff accounts for each role.',
    steps: 'Technician/CRM/lab admin attempt endpoints outside their permission set.',
    expected: 'Technician: samples list 200, payments 403, users 403, settings 403, tests create 403, publish report 403, samples assign 403. CRM: payments 200, tests list 200, tests create 403, settings 403, users 403, samples 403. Lab admin: settings 200, users 200.',
    severity: 'Critical',
  }, async () => {
    const checks = [
      ['tech samples list', '/admin/samples', tech, 200],
      ['tech payments', '/admin/payments', tech, 403],
      ['tech users', '/admin/users', tech, 403],
      ['tech settings', '/admin/settings', tech, 403],
      ['tech audit logs', '/admin/audit-logs', tech, 403],
      ['crm payments', '/admin/payments', crm, 200],
      ['crm tests list', '/admin/tests', crm, 200],
      ['crm settings', '/admin/settings', crm, 403],
      ['crm users', '/admin/users', crm, 403],
      ['crm samples', '/admin/samples', crm, 403],
      ['crm audit logs', '/admin/audit-logs', crm, 403],
      ['labadmin settings', '/admin/settings', labadmin, 200],
      ['labadmin users', '/admin/users', labadmin, 200],
    ];
    const results = [];
    for (const [label, path, token, expected] of checks) {
      const res = await get(path, { token });
      expectStatus(res, expected, label);
      results.push(`${label}=${res.status}`);
    }
    const techCreateTest = await post('/admin/tests', { code: 'TECHDENY', category_id: 1, name: 'x', sample_type: 'Blood', report_turnaround_hours: 24 }, { token: tech });
    expectStatus(techCreateTest, 403, 'tech create test');
    const techPublish = await post(`/admin/reports/${reportId}/publish`, {}, { token: tech });
    expectStatus(techPublish, 403, 'tech publish report');
    const techSampleAssign = await post(`/admin/samples/${ctx.adminAppt.sample_collection.id}/assign`, { staff_id: 1 }, { token: tech });
    expectStatus(techSampleAssign, 403, 'tech assign sample');
    const crmSettingsPut = await put('/admin/settings', { lab_name: 'Hacked by CRM' }, { token: crm });
    expectStatus(crmSettingsPut, 403, 'crm settings update');
    const crmCreateTest = await post('/admin/tests', { code: 'CRMDENY', category_id: 1, name: 'x', sample_type: 'Blood', report_turnaround_hours: 24 }, { token: crm });
    expectStatus(crmCreateTest, 403, 'crm create test');
    const crmExport = await get('/admin/appointments/export', { token: crm });
    expectStatus(crmExport, 200, 'crm export allowed');
    return { actual: `matrix ok (${results.join(', ')}); tech create test/publish/assign sample=403; crm settings update/create test=403; crm export=200` };
  });

  await tc({
    id: 'ADM-35', module: 'Catalogue', type: 'positive+security',
    scenario: 'Import template download works for admins and is permission-gated',
    preconditions: 'Super admin and tech signed in.',
    steps: 'GET /admin/tests/import/template?format=csv as admin; ?format=xlsx; invalid format; as technician.',
    expected: 'CSV 200 text/csv with Test Name header; xlsx 200; invalid format 422; technician 403.',
    severity: 'Medium',
  }, async () => {
    const csv = await get('/admin/tests/import/template?format=csv', { token: admin });
    expectStatus(csv, 200, 'csv template');
    expect((csv.headers['content-type'] || '').includes('text/csv'), `content-type=${csv.headers['content-type']}`);
    expect(csv.text.includes('Test Name') && csv.text.includes('Selling Amount'), 'CSV headers missing');
    const xlsx = await get('/admin/tests/import/template?format=xlsx', { token: admin });
    expectStatus(xlsx, 200, 'xlsx template');
    expect((xlsx.headers['content-type'] || '').includes('spreadsheet'), `xlsx content-type=${xlsx.headers['content-type']}`);
    const bad = await get('/admin/tests/import/template?format=pdf', { token: admin });
    expectStatus(bad, 422, 'invalid format');
    const denied = await get('/admin/tests/import/template?format=csv', { token: tech });
    expectStatus(denied, 403, 'tech template');
    return { actual: `csv=${csv.bytes} bytes, xlsx=${xlsx.bytes} bytes, invalid format=422, technician=403` };
  });
}
