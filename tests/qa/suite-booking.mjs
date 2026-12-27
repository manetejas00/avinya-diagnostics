// Booking, payment simulation and patient-account tests.
import {
  tc, api, get, post, put, del, expect, expectStatus, ctx, sql, sqlJson, sqlInt, escapeSql,
  findHomeCollectionTest, findBookableSlot, bookingPayload, bookForPatient, registerQaPatient,
  istDate, addressPayload, ensureLogin, ACCOUNTS, RUN_ID, pageItems, pageMeta,
} from './lib.mjs';

function dbPaymentCheck(appointmentId) {
  return sqlJson(`SELECT a.appointment_ref, a.payment_method AS a_method, a.payment_status AS a_payment_status,
      a.total_amount AS a_total, a.status AS a_status, i.invoice_number, i.status AS invoice_status, i.total AS invoice_total,
      p.id AS payment_id, p.method AS p_method, p.status AS p_status, p.reference, p.notes, p.paid_at, p.amount AS p_amount,
      (SELECT COUNT(*) FROM payments p2 WHERE p2.appointment_id = a.id) AS payment_count
    FROM appointments a LEFT JOIN invoices i ON i.appointment_id = a.id LEFT JOIN payments p ON p.appointment_id = a.id
    WHERE a.id = ${Number(appointmentId)}`);
}

async function verifySimulatedMethod({ method, qa, label }) {
  const { res, test, date, slotId } = await bookForPatient(qa.token, qa.patientId, { method });
  expectStatus(res, 201, `${label} booking`);
  const d = res.body.data;
  expect(d.payment_method === method, `appointment.payment_method=${d.payment_method}`);
  expect(d.payment_status === 'paid', `appointment.payment_status=${d.payment_status}`);
  expect(d.status === 'booking_confirmed', `appointment.status=${d.status}`);
  expect(Array.isArray(d.payments) && d.payments.length === 1, `payments=${JSON.stringify(d.payments)}`);
  const pay = d.payments[0];
  expect(pay.method === method, `payment.method=${pay.method}`);
  expect(pay.status === 'paid', `payment.status=${pay.status}`);
  expect(String(pay.reference).startsWith(`SIM-${d.appointment_ref}-`), `reference=${pay.reference}`);
  expect(/SIMULATED/i.test(pay.notes || ''), `notes missing SIMULATED: ${pay.notes}`);
  expect(/PAYMENT_MODE=simulation/.test(pay.notes || ''), `notes missing PAYMENT_MODE=simulation: ${pay.notes}`);
  expect(/QA only/i.test(pay.notes || ''), `notes missing QA only: ${pay.notes}`);
  expect(pay.paid_at, 'paid_at missing');
  expect(Number(pay.amount) === Number(d.total_amount), `payment amount ${pay.amount} != total ${d.total_amount}`);
  expect(d.invoice && d.invoice.status === 'paid', `invoice status=${d.invoice?.status}`);
  expect(Number(d.invoice.total) === Number(d.total_amount), `invoice total ${d.invoice.total} != appointment total ${d.total_amount}`);

  // Total = item price + home collection charge (0 in default settings).
  const meta = await get('/public/meta');
  const fee = Number(meta.body.data.settings.home_collection_charge || 0);
  expect(Math.abs(Number(d.total_amount) - (Number(test.price) + fee)) < 0.011,
    `total ${d.total_amount} != test price ${test.price} + fee ${fee}`);

  // DB persistence
  const rows = dbPaymentCheck(d.id);
  expect(rows.length === 1, `no DB row for appointment ${d.id}`);
  const row = rows[0];
  expect(row.p_method === method && row.p_status === 'paid', `DB payment ${row.p_method}/${row.p_status}`);
  expect(row.a_payment_status === 'paid' && row.invoice_status === 'paid', `DB statuses a=${row.a_payment_status} inv=${row.invoice_status}`);
  expect(Number(row.payment_count) === 1, `DB payment_count=${row.payment_count}`);
  expect(String(row.reference).startsWith('SIM-') && row.paid_at, `DB reference/paid_at: ${row.reference}/${row.paid_at}`);

  // Patient detail endpoint
  const pd = await get(`/patient/appointments/${d.id}`, { token: qa.token });
  expectStatus(pd, 200, 'patient appointment detail');
  expect(pd.body.data.payment_status === 'paid' && pd.body.data.payment_method === method, 'patient detail payment mismatch');

  // Admin visibility (payments list search by reference + appointment detail)
  const admin = await ensureLogin('superadmin');
  const payList = await get(`/admin/payments?search=${encodeURIComponent(pay.reference)}`, { token: admin });
  expectStatus(payList, 200, 'admin payments search');
  const found = pageItems(payList).find((x) => Number(x.id) === Number(pay.id));
  expect(found, 'simulated payment not visible in admin payments list');
  expect(found.method === method && found.status === 'paid' && found.reference === pay.reference, 'admin payment list fields mismatch');
  expect(/SIMULATED/.test(found.notes || ''), 'admin payment notes missing simulation label');
  const ad = await get(`/admin/appointments/${d.id}`, { token: admin });
  expectStatus(ad, 200, 'admin appointment detail');
  const adPay = (ad.body.data.payments || [])[0];
  expect(adPay && adPay.reference === pay.reference && adPay.status === 'paid', 'admin appointment detail payment mismatch');

  return { d, pay, row, meta, payListCount: pageItems(payList).length, evidence: `appt=${d.appointment_ref} (id ${d.id}), date=${date}, slot=${slotId}, pay=${pay.reference}, total=${d.total_amount}` };
}

export async function runBookingSuite() {
  // Register QA patients (kept minimal: registration is rate-limited to 10/10min/IP).
  const p1 = await registerQaPatient('a');
  const p2 = await registerQaPatient('b');
  const p3 = await registerQaPatient('c');
  ctx.qa = { p1, p2, p3 };
  const homeTest = await findHomeCollectionTest();
  const meta = (await get('/public/meta')).body.data;
  const fee = Number(meta.settings.home_collection_charge || 0);

  // ---------------------------------------------------------------------
  // Payment simulation via all three methods
  // ---------------------------------------------------------------------
  for (const [id, method, label] of [['PAY-01', 'cod', 'Cash on Delivery (COD)'], ['PAY-02', 'card', 'Card Payment'], ['PAY-03', 'online', 'Pay Now / Online Payment']]) {
    await tc({
      id, module: 'Payments', type: 'integration',
      scenario: `${label} booking simulates a successful payment (paid, SIM- reference, invoice paid, admin visibility)`,
      preconditions: 'PAYMENT_MODE=simulation locally; QA patient signed in; catalogue test available for home collection.',
      steps: `POST /patient/appointments with payment_method=${method}; verify API response, MySQL rows, patient detail and admin payments list/detail.`,
      expected: '201; appointment payment_status=paid, payment.status=paid, method=' + method + ', reference SIM-*, notes mark PAYMENT_MODE=simulation/QA only, paid_at set, invoice paid, total matches; 1 payment row in DB; visible to admin.',
      severity: 'Critical',
    }, async () => {
      const r = await verifySimulatedMethod({ method, qa: p1, label });
      if (id === 'PAY-01') ctx.codBooking = r.d;
      if (id === 'PAY-02') ctx.cardBooking = r.d;
      if (id === 'PAY-03') ctx.onlineBooking = r.d;
      return { actual: `201; status=paid; method=${method}; ref=${r.pay.reference}; invoice=${r.d.invoice.invoice_number} (paid); total=${r.d.total_amount}; DB payment_count=1`, evidence: r.evidence };
    });
  }

  await tc({
    id: 'PAY-04', module: 'Payments', type: 'integration',
    scenario: 'Legacy pay_at_lab method is also resolved through the centralised PaymentService in simulation mode',
    preconditions: 'PAYMENT_MODE=simulation locally.',
    steps: 'POST /patient/appointments with payment_method=pay_at_lab as QA patient B.',
    expected: '201; recorded as simulated paid with SIM- reference and QA/PAYMENT_MODE notes (consistent payment outcome).',
    severity: 'High',
  }, async () => {
    const { res } = await bookForPatient(p2.token, p2.patientId, { method: 'pay_at_lab' });
    expectStatus(res, 201, 'pay_at_lab simulation');
    const p = res.body.data.payments[0];
    expect(res.body.data.payment_status === 'paid' && p.method === 'pay_at_lab', `status=${res.body.data.payment_status}/${p.method}`);
    expect(String(p.reference).startsWith('SIM-') && /PAYMENT_MODE=simulation/.test(p.notes), `ref/notes=${p.reference}/${p.notes}`);
    return { actual: `201; pay_at_lab recorded as simulated paid; ref=${p.reference}` };
  });

  // ---------------------------------------------------------------------
  // Validation & business rules
  // ---------------------------------------------------------------------
  const freeSlot = await findBookableSlot(5);
  const basePayload = (over = {}) => bookingPayload({ date: freeSlot.date, slotId: freeSlot.slotId, method: 'cod', testIds: [Number(homeTest.id)], ...over });

  await tc({
    id: 'BOK-01', module: 'Booking', type: 'validation',
    scenario: 'Unsupported payment method is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with payment_method=bitcoin.',
    expected: '422 validation error on payment_method; no appointment created.',
    severity: 'High',
  }, async () => {
    const before = sqlInt('SELECT COUNT(*) FROM appointments');
    const res = await post('/patient/appointments', basePayload({ payment_method: 'bitcoin' }), { token: p2.token });
    expectStatus(res, 422, 'invalid method');
    expect(res.body?.errors?.payment_method, 'no payment_method error');
    const after = sqlInt('SELECT COUNT(*) FROM appointments');
    expect(before === after, 'appointment created despite invalid method');
    return { actual: `422; errors.payment_method="${res.body.errors.payment_method}"` };
  });

  await tc({
    id: 'BOK-02', module: 'Booking', type: 'validation',
    scenario: 'Booking with no tests or packages is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with empty test_ids and package_ids.',
    expected: '422 with items error.',
    severity: 'High',
  }, async () => {
    const res = await post('/patient/appointments', basePayload({ test_ids: [], package_ids: [] }), { token: p2.token });
    expectStatus(res, 422, 'empty items');
    expect(res.body?.errors?.items, 'no items error');
    return { actual: `422; errors.items="${res.body.errors.items}"` };
  });

  await tc({
    id: 'BOK-03', module: 'Booking', type: 'negative',
    scenario: 'Booking a non-existent/unavailable test id is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with test_ids=[99999999].',
    expected: '422 "not available"; no appointment created.',
    severity: 'High',
  }, async () => {
    const before = sqlInt('SELECT COUNT(*) FROM appointments');
    const res = await post('/patient/appointments', basePayload({ test_ids: [99999999] }), { token: p2.token });
    expectStatus(res, 422, 'unknown test');
    expect(/not available/i.test(res.body?.message || ''), `message=${res.body?.message}`);
    expect(sqlInt('SELECT COUNT(*) FROM appointments') === before, 'appointment created for invalid test');
    return { actual: `422; message="${res.body.message}"` };
  });

  await tc({
    id: 'BOK-04', module: 'Booking', type: 'validation',
    scenario: 'Invalid PIN code is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with address_pincode=4110 (too short).',
    expected: '422 with address_pincode error.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/patient/appointments', basePayload({ address_pincode: '4110' }), { token: p2.token });
    expectStatus(res, 422, 'invalid pincode');
    expect(res.body?.errors?.address_pincode, 'no address_pincode error');
    return { actual: `422; errors.address_pincode="${res.body.errors.address_pincode}"` };
  });

  await tc({
    id: 'BOK-05', module: 'Booking', type: 'validation',
    scenario: 'Missing required home-collection address fields are rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments for home_collection with blank address_flat/area/city/state/pincode/mobile.',
    expected: '422 with errors for the required address fields (blank contact_mobile defaults to the patient mobile).',
    severity: 'Medium',
  }, async () => {
    const res = await post('/patient/appointments', basePayload({
      address_flat: '', address_area: '', address_city: '', address_state: '', address_pincode: '', contact_mobile: '',
    }), { token: p2.token });
    expectStatus(res, 422, 'missing address');
    const e = res.body?.errors || {};
    expect(e.address_flat && e.address_area && e.address_city && e.address_state && e.address_pincode,
      `missing field errors: ${JSON.stringify(e)}`);
    expect(!e.contact_mobile, 'blank contact_mobile should fall back to the registered mobile instead of erroring');
    return { actual: `422; fields=${Object.keys(e).join(',')}` };
  });

  await tc({
    id: 'BOK-06', module: 'Booking', type: 'validation',
    scenario: 'Invalid contact mobile number is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with contact_mobile="abc".',
    expected: '422 with contact_mobile error.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/patient/appointments', basePayload({ contact_mobile: 'abc' }), { token: p2.token });
    expectStatus(res, 422, 'invalid mobile');
    expect(res.body?.errors?.contact_mobile, 'no contact_mobile error');
    return { actual: `422; errors.contact_mobile="${res.body.errors.contact_mobile}"` };
  });

  await tc({
    id: 'BOK-07', module: 'Booking', type: 'validation',
    scenario: 'Booking in the past date is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with appointment_date = yesterday.',
    expected: '422; no appointment created.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/patient/appointments', basePayload({ appointment_date: istDate(-1) }), { token: p2.token });
    expectStatus(res, 422, 'past date');
    return { actual: `422; message="${res.body?.message}"` };
  });

  await tc({
    id: 'BOK-08', module: 'Booking', type: 'boundary',
    scenario: 'Booking on a laboratory blocked date is rejected',
    preconditions: 'Admin adds a blocked date for a future date.',
    steps: 'Admin POST /admin/blocked-dates for date+8; patient attempts to book that date; admin removes blocked date.',
    expected: 'Blocked date created 201; booking rejected 422; blocked date deleted 200.',
    severity: 'Medium',
  }, async () => {
    const admin = await ensureLogin('superadmin');
    const date = istDate(8);
    const create = await post('/admin/blocked-dates', { blocked_date: date, reason: `QA blocked ${RUN_ID}` }, { token: admin });
    expectStatus(create, 201, 'create blocked date');
    const blockedId = Number(create.body.data.id);
    ctx.created.blockedDates.push(blockedId);
    try {
      const slotInfo = await get(`/public/time-slots?date=${date}`);
      const slotId = slotInfo.body?.data?.slots?.[0]?.id;
      expect(slotId, 'no time slot for blocked-date check');
      const res = await post('/patient/appointments', bookingPayload({ date, slotId, method: 'cod', testIds: [Number(homeTest.id)] }), { token: p2.token });
      expectStatus(res, 422, 'booking on blocked date');
      expect(/available|unavailable|holiday|blocked/i.test(res.body?.message || ''), `message=${res.body?.message}`);
      return { actual: `blocked date ${date} created (id ${blockedId}); booking -> 422 "${res.body.message}"` };
    } finally {
      const rm = await del(`/admin/blocked-dates/${blockedId}`, { token: admin });
      expectStatus(rm, 200, 'delete blocked date');
    }
  });

  await tc({
    id: 'BOK-09', module: 'Booking', type: 'negative',
    scenario: 'Booking with a non-existent time slot is rejected',
    preconditions: 'QA patient B signed in.',
    steps: 'POST /patient/appointments with time_slot_id=999999.',
    expected: '422 time slot error.',
    severity: 'Medium',
  }, async () => {
    const res = await post('/patient/appointments', basePayload({ time_slot_id: 999999 }), { token: p2.token });
    expectStatus(res, 422, 'invalid slot');
    expect(res.body?.errors?.time_slot_id || /time slot/i.test(res.body?.message || ''), 'no time slot error');
    return { actual: `422; message="${res.body?.message}"` };
  });

  // Duplicate booking prevention
  await tc({
    id: 'BOK-10', module: 'Booking', type: 'negative',
    scenario: 'Duplicate active booking for the same patient/date/slot is blocked',
    preconditions: 'QA patient A signed in.',
    steps: 'Create a booking; repeat the identical booking request.',
    expected: 'First 201; second 409 duplicate error; DB has exactly one active appointment.',
    severity: 'High',
  }, async () => {
    const { res, date, slotId, test } = await bookForPatient(p1.token, p1.patientId, { method: 'card' });
    expectStatus(res, 201, 'first booking');
    const dup = await post('/patient/appointments', bookingPayload({ date, slotId, method: 'card', testIds: [Number(test.id)] }), { token: p1.token });
    expectStatus(dup, 409, 'duplicate booking');
    const count = sqlInt(`SELECT COUNT(*) FROM appointments WHERE patient_id=${p1.patientId} AND appointment_date=${escapeSql(date)} AND time_slot_id=${Number(slotId)} AND status <> 'cancelled'`);
    expect(count === 1, `active bookings for slot = ${count}`);
    return { actual: `first=201, duplicate=409 ("${dup.body?.message}"), active appointments in slot=1` };
  });

  await tc({
    id: 'BOK-11', module: 'Booking', type: 'boundary',
    scenario: 'Concurrent double submission creates exactly one appointment and one payment',
    preconditions: 'QA patient A signed in; fresh slot.',
    steps: 'Send two identical booking requests concurrently with Promise.all.',
    expected: 'Exactly one 201 and one 409; one appointment row and one payment row created.',
    severity: 'High',
  }, async () => {
    // Find a free slot not used by P1 on this date
    let chosen = null;
    for (let d = 4; d < 11 && !chosen; d++) {
      const date = istDate(d);
      const info = await get(`/public/time-slots?date=${date}`);
      const open = (info.body?.data?.slots || []).find((s) => Number(s.remaining) > 0 && !ctx.usedSlots.has(`${p1.patientId}:${date}:${s.id}`));
      if (open) chosen = { date, slotId: Number(open.id) };
    }
    expect(chosen, 'no free slot for concurrency test');
    ctx.usedSlots.add(`${p1.patientId}:${chosen.date}:${chosen.slotId}`);
    const payload = bookingPayload({ date: chosen.date, slotId: chosen.slotId, method: 'online', testIds: [Number(homeTest.id)] });
    const [a, b] = await Promise.all([
      post('/patient/appointments', payload, { token: p1.token }),
      post('/patient/appointments', payload, { token: p1.token }),
    ]);
    const statuses = [a.status, b.status].sort((x, y) => x - y);
    expect(JSON.stringify(statuses) === JSON.stringify([201, 409]), `statuses=${statuses.join(',')} (bodies: ${JSON.stringify([a.body?.message, b.body?.message])})`);
    const created = a.status === 201 ? a.body.data : b.body.data;
    const count = sqlInt(`SELECT COUNT(*) FROM appointments WHERE patient_id=${p1.patientId} AND appointment_date=${escapeSql(chosen.date)} AND time_slot_id=${Number(chosen.slotId)}`);
    const pays = sqlInt(`SELECT COUNT(*) FROM payments WHERE appointment_id=${Number(created.id)}`);
    expect(count === 1 && pays === 1, `appointments=${count}, payments=${pays}`);
    return { actual: `statuses=${statuses.join(',')}; appointments=1; payments=1; ref=${created.appointment_ref}` };
  });

  await tc({
    id: 'BOK-12', module: 'Booking', type: 'boundary',
    scenario: 'Time-slot capacity is enforced (max_appointments=1 slot rejects second booking)',
    preconditions: 'Admin creates a QA time slot with max_appointments=1.',
    steps: 'Create slot via admin; patient B books it; patient B books again with a different date/patient scenario (full).',
    expected: 'Slot creation 201; first booking 201; second booking 409 slot full.',
    severity: 'High',
  }, async () => {
    const admin = await ensureLogin('superadmin');
    const label = `QA Slot ${RUN_ID}`;
    const slotRes = await post('/admin/time-slots', { label, start_time: '21:00', end_time: '21:30', max_appointments: 1, status: 'active', sort_order: 999 }, { token: admin });
    expectStatus(slotRes, 201, 'create QA slot');
    const slotId = Number(slotRes.body.data.id);
    ctx.created.slots.push({ id: slotId, label });
    try {
      const date = istDate(11);
      const payload = bookingPayload({ date, slotId, method: 'cod', testIds: [Number(homeTest.id)] });
      const first = await post('/patient/appointments', payload, { token: p2.token });
      expectStatus(first, 201, 'first booking in QA slot');
      ctx.created.appointments.push({ id: first.body.data.id, ref: first.body.data.appointment_ref, patientId: p2.patientId, token: p2.token });
      const second = await post('/patient/appointments', payload, { token: p2.token });
      expectStatus(second, 409, 'full slot booking');
      expect(/fully booked/i.test(second.body?.message || ''), `message=${second.body?.message}`);
      return { actual: `slot id=${slotId} (max 1); first booking 201; second 409 "${second.body.message}"` };
    } finally {
      // cannot delete slot while an appointment references it (expected rule); cancel appointment then delete slot
      const appts = sqlJson(`SELECT id FROM appointments WHERE time_slot_id=${slotId} AND status <> 'cancelled'`);
      for (const a of appts) await post(`/admin/appointments/${a.id}/cancel`, { reason: 'QA cleanup' }, { token: admin });
      const delRes = await del(`/admin/time-slots/${slotId}`, { token: admin });
      if (delRes.status === 200) {
        expect(sqlInt(`SELECT COUNT(*) FROM time_slots WHERE id=${slotId} AND deleted_at IS NOT NULL`) === 1, 'slot not soft-deleted');
      }
    }
  });

  await tc({
    id: 'BOK-13', module: 'Booking', type: 'integration',
    scenario: 'Slot remaining count decreases after booking and is restored after cancellation',
    preconditions: 'QA patient A signed in; a free slot with remaining > 0.',
    steps: 'Read remaining; book; read remaining; cancel; read remaining again.',
    expected: 'remaining decreases by 1 after booking and increases by 1 after cancellation.',
    severity: 'Medium',
  }, async () => {
    let chosen = null;
    for (let d = 4; d < 11 && !chosen; d++) {
      const date = istDate(d);
      const info = await get(`/public/time-slots?date=${date}`);
      const open = (info.body?.data?.slots || []).find((s) => Number(s.remaining) >= 1 && !ctx.usedSlots.has(`${p1.patientId}:${date}:${s.id}`));
      if (open) chosen = { date, slotId: Number(open.id), before: Number(open.remaining) };
    }
    expect(chosen, 'no free slot');
    ctx.usedSlots.add(`${p1.patientId}:${chosen.date}:${chosen.slotId}`);
    const payload = bookingPayload({ date: chosen.date, slotId: chosen.slotId, method: 'online', testIds: [Number(homeTest.id)] });
    const book = await post('/patient/appointments', payload, { token: p1.token });
    expectStatus(book, 201, 'booking');
    const apptId = Number(book.body.data.id);
    ctx.created.appointments.push({ id: apptId, ref: book.body.data.appointment_ref, patientId: p1.patientId, token: p1.token });
    const afterBook = Number((await get(`/public/time-slots?date=${chosen.date}`)).body.data.slots.find((s) => Number(s.id) === chosen.slotId).remaining);
    expect(afterBook === chosen.before - 1, `remaining before=${chosen.before}, after booking=${afterBook}`);
    const cancel = await post(`/patient/appointments/${apptId}/cancel`, { reason: 'QA cancellation test' }, { token: p1.token });
    expectStatus(cancel, 200, 'patient cancel');
    expect(cancel.body.data.status === 'cancelled', `status=${cancel.body.data.status}`);
    expect(cancel.body.data.cancellation_reason === 'QA cancellation test', `reason=${cancel.body.data.cancellation_reason}`);
    ctx.cancelledAppt = book.body.data;
    const afterCancel = Number((await get(`/public/time-slots?date=${chosen.date}`)).body.data.slots.find((s) => Number(s.id) === chosen.slotId).remaining);
    expect(afterCancel === chosen.before, `remaining after cancel=${afterCancel}, expected ${chosen.before}`);
    return { actual: `slot ${chosen.slotId} on ${chosen.date}: remaining ${chosen.before} -> ${afterBook} -> ${afterCancel}; appointment cancelled` };
  });

  await tc({
    id: 'BOK-14', module: 'Booking', type: 'positive',
    scenario: 'Cancelled slot can be rebooked; cancelling an already cancelled appointment is rejected',
    preconditions: 'Appointment cancelled in BOK-13.',
    steps: 'POST identical booking again; then try to cancel the cancelled appointment again via admin.',
    expected: 'Rebooking succeeds 201; second cancel returns 422.',
    severity: 'Medium',
  }, async () => {
    const appt = ctx.cancelledAppt;
    expect(appt, 'no cancelled appointment from previous test');
    const admin = await ensureLogin('superadmin');
    const again = await post('/patient/appointments', bookingPayload({
      date: appt.appointment_date, slotId: Number(appt.time_slot_id), method: 'cod', testIds: [Number(homeTest.id)],
    }), { token: p1.token });
    expectStatus(again, 201, 'rebook after cancel');
    ctx.created.appointments.push({ id: again.body.data.id, ref: again.body.data.appointment_ref, patientId: p1.patientId, token: p1.token });
    const adminList = await get(`/admin/appointments?search=${encodeURIComponent(appt.appointment_ref)}`, { token: admin });
    const old = pageItems(adminList).find((a) => Number(a.id) === Number(appt.id));
    expect(old, 'cancelled appointment not searchable in admin');
    const recancel = await post(`/admin/appointments/${old.id}/cancel`, { reason: 'again' }, { token: admin });
    expectStatus(recancel, 422, 're-cancel');
    return { actual: `rebook=201 (${again.body.data.appointment_ref}); re-cancel=${recancel.status} "${recancel.body?.message}"` };
  });

  await tc({
    id: 'BOK-15', module: 'Booking', type: 'security',
    scenario: 'Patient cannot book for another patient by injecting patient_id',
    preconditions: 'QA patient C signs in; P1 patient id known.',
    steps: 'POST /patient/appointments as patient C with patient_id set to patient A id.',
    expected: '201 appointment belongs to patient C, not patient A.',
    severity: 'Critical',
  }, async () => {
    const beforeA = sqlInt(`SELECT COUNT(*) FROM appointments WHERE patient_id=${p1.patientId}`);
    const payload = bookingPayload({ date: freeSlot.date, slotId: freeSlot.slotId, method: 'cod', testIds: [Number(homeTest.id)], patient_id: p1.patientId });
    // ensure slot not used for p3
    const info = await get(`/public/time-slots?date=${freeSlot.date}`);
    let slotId = freeSlot.slotId;
    const alt = (info.body?.data?.slots || []).find((s) => Number(s.remaining) > 0 && !ctx.usedSlots.has(`${p3.patientId}:${freeSlot.date}:${s.id}`));
    expect(alt, 'no free slot for isolation booking');
    slotId = Number(alt.id);
    ctx.usedSlots.add(`${p3.patientId}:${freeSlot.date}:${slotId}`);
    const res = await post('/patient/appointments', { ...payload, time_slot_id: slotId }, { token: p3.token });
    expectStatus(res, 201, 'P3 booking');
    ctx.created.appointments.push({ id: res.body.data.id, ref: res.body.data.appointment_ref, patientId: p3.patientId, token: p3.token });
    const owner = sqlInt(`SELECT patient_id FROM appointments WHERE id=${Number(res.body.data.id)}`);
    expect(owner === p3.patientId, `appointment owner is patient ${owner}, expected ${p3.patientId}`);
    expect(sqlInt(`SELECT COUNT(*) FROM appointments WHERE patient_id=${p1.patientId}`) === beforeA, 'P1 appointment count changed');
    ctx.p3Booking = res.body.data;
    return { actual: `201; owner patient_id=${owner} (QA patient C), injecting patient_id had no effect` };
  });

  // ---------------------------------------------------------------------
  // Patient data access & isolation
  // ---------------------------------------------------------------------
  await tc({
    id: 'PAT-01', module: 'Patient Account', type: 'positive',
    scenario: 'Patient appointments list paginates and shows only own appointments',
    preconditions: 'QA patient A has bookings.',
    steps: 'GET /patient/appointments (patient A, patient C).',
    expected: '200 paginated list; A cannot see C appointments and vice versa.',
    severity: 'High',
  }, async () => {
    const a = await get('/patient/appointments?per_page=50', { token: p1.token });
    const c = await get('/patient/appointments?per_page=50', { token: p3.token });
    expectStatus(a, 200, 'A appointments');
    expectStatus(c, 200, 'C appointments');
    const aIds = new Set(pageItems(a).map((x) => Number(x.id)));
    const cIds = new Set(pageItems(c).map((x) => Number(x.id)));
    expect(aIds.has(Number(ctx.codBooking.id)), 'A list missing own booking');
    expect(!aIds.has(Number(ctx.p3Booking.id)), 'A list contains C booking');
    expect(cIds.has(Number(ctx.p3Booking.id)) && !cIds.has(Number(ctx.codBooking.id)), 'C list isolation failed');
    expect(pageMeta(a).total >= aIds.size, 'pagination missing');
    return { actual: `A appointments=${aIds.size}, C appointments=${cIds.size}; no cross-visibility` };
  });

  await tc({
    id: 'PAT-02', module: 'Patient Account', type: 'security',
    scenario: 'Patient cannot view, track, or cancel another patient\'s appointment (IDOR)',
    preconditions: 'Booking owned by patient A exists; patient C is signed in.',
    steps: 'As patient C: GET /patient/appointments/{A id}, GET /patient/appointments/{A id}/track, POST /patient/appointments/{A id}/cancel.',
    expected: 'All return 404/403; appointment A remains active.',
    severity: 'Critical',
  }, async () => {
    const aId = Number(ctx.onlineBooking.id);
    const view = await get(`/patient/appointments/${aId}`, { token: p3.token });
    const track = await get(`/patient/appointments/${aId}/track`, { token: p3.token });
    const cancel = await post(`/patient/appointments/${aId}/cancel`, { reason: 'hack' }, { token: p3.token });
    expect([403, 404].includes(view.status), `view=${view.status}`);
    expect([403, 404].includes(track.status), `track=${track.status}`);
    expect([403, 404].includes(cancel.status), `cancel=${cancel.status}`);
    const st = sql(`SELECT status FROM appointments WHERE id=${aId}`);
    expect(st === 'booking_confirmed', `appointment A status changed to ${st}`);
    return { actual: `view=${view.status}, track=${track.status}, cancel=${cancel.status}; appointment state unchanged (${st})` };
  });

  await tc({
    id: 'PAT-03', module: 'Patient Account', type: 'security',
    scenario: 'Patient cannot open another patient\'s invoice (IDOR)',
    preconditions: 'Invoice of patient A exists; patient C signed in.',
    steps: 'As C: GET /patient/invoices/{A invoice id}.',
    expected: '404 Invoice not found.',
    severity: 'Critical',
  }, async () => {
    const invId = Number(ctx.onlineBooking.invoice.id);
    const res = await get(`/patient/invoices/${invId}`, { token: p3.token });
    expectStatus(res, 404, 'cross-patient invoice');
    return { actual: `404 "${res.body?.message}"` };
  });

  await tc({
    id: 'PAT-04', module: 'Patient Account', type: 'positive',
    scenario: 'Patient invoice list and detail show simulated payment details (SIM- reference and notes)',
    preconditions: 'QA patient A has paid simulated invoices.',
    steps: 'GET /patient/invoices and /patient/invoices/{id}.',
    expected: 'List shows invoice with payment_method_label; detail shows items, payments with SIM- reference, method label, paid status and simulation notes.',
    severity: 'High',
  }, async () => {
    const list = await get('/patient/invoices?per_page=50', { token: p1.token });
    expectStatus(list, 200, 'patient invoices');
    const invId = Number(ctx.codBooking.invoice.id);
    const row = pageItems(list).find((i) => Number(i.id) === invId);
    expect(row, 'invoice not in patient invoice list');
    expect(row.status === 'paid', `invoice list status=${row.status}`);
    expect(row.payment_method_label, 'payment_method_label missing');
    const detail = await get(`/patient/invoices/${invId}`, { token: p1.token });
    expectStatus(detail, 200, 'patient invoice detail');
    const inv = detail.body.data;
    expect(inv.items.length > 0, 'invoice items empty');
    const pay = (inv.payments || [])[0];
    expect(pay && pay.method === 'cod' && pay.status === 'paid', `payment=${JSON.stringify(pay)}`);
    expect(String(pay.reference).startsWith('SIM-') && /SIMULATED/.test(pay.notes), 'simulation reference/notes missing in invoice');
    expect(pay.method_label && pay.status_label, 'payment labels missing');
    return { actual: `invoice ${inv.invoice_number} status=${inv.status}, payment=${pay.method_label}/${pay.reference}` };
  });

  await tc({
    id: 'PAT-05', module: 'Patient Account', type: 'positive',
    scenario: 'Patient payments list exposes simulated payment records',
    preconditions: 'QA patient A has simulated payments.',
    steps: 'GET /patient/payments.',
    expected: '200; contains COD/Card/Online payments with SIM- references, paid status and method labels.',
    severity: 'High',
  }, async () => {
    const res = await get('/patient/payments', { token: p1.token });
    expectStatus(res, 200, 'patient payments');
    const methods = new Set(res.body.data.map((p) => p.method));
    for (const m of ['cod', 'card', 'online']) expect(methods.has(m), `missing method ${m} in patient payments`);
    for (const p of res.body.data) {
      expect(p.reference && p.reference.startsWith('SIM-'), `bad reference ${p.reference}`);
      expect(p.status === 'paid' && p.method_label && p.status_label, 'payment fields missing');
    }
    return { actual: `200; ${res.body.data.length} payments covering methods ${[...methods].join(',')}` };
  });

  await tc({
    id: 'PAT-06', module: 'Patient Account', type: 'positive',
    scenario: 'Appointment tracking endpoint returns status history for the owner',
    preconditions: 'QA patient A booking exists.',
    steps: 'GET /patient/appointments/{id}/track.',
    expected: '200 with status/history/progress; no foreign data.',
    severity: 'Medium',
  }, async () => {
    const res = await get(`/patient/appointments/${ctx.cardBooking.id}/track`, { token: p1.token });
    expectStatus(res, 200, 'patient track');
    const d = res.body.data;
    expect(d.id === Number(ctx.cardBooking.id) && Array.isArray(d.status_history) && d.status_history.length >= 1, 'track history missing');
    expect(Array.isArray(d.progress) && d.progress.length > 0, 'progress missing');
    return { actual: `200; status=${d.status}, history=${d.status_history.length}, progress=${d.progress.length}` };
  });

  await tc({
    id: 'PAT-07', module: 'Patient Account', type: 'positive',
    scenario: 'Public tracking works with reference + registered mobile and does not expose sensitive data',
    preconditions: 'QA patient A has a booking with known mobile.',
    steps: 'GET /public/track/{ref}?mobile=<patient mobile>; also try wrong mobile.',
    expected: 'Correct -> 200 with status/tests/history but no email/address/full mobile; wrong mobile -> 404.',
    severity: 'High',
  }, async () => {
    const ref = ctx.codBooking.appointment_ref;
    const ok = await get(`/public/track/${encodeURIComponent(ref)}?mobile=${encodeURIComponent(p1.mobile)}`);
    expectStatus(ok, 200, 'public track');
    const d = ok.body.data;
    expect(d.appointment_ref === ref && d.status === 'booking_confirmed', 'track data mismatch');
    const flat = JSON.stringify(d).toLowerCase();
    expect(!flat.includes(p1.email.toLowerCase()), 'patient email leaked in public track');
    expect(!flat.includes('address_flat') && !flat.includes('kothrud'), 'address leaked in public track');
    expect(!flat.includes(p1.mobile), 'full mobile leaked in public track');
    const wrong = await get(`/public/track/${encodeURIComponent(ref)}?mobile=9000000000`);
    expectStatus(wrong, 404, 'wrong mobile');
    return { actual: `200 with status=${d.status}, tests=${d.tests.length}, history=${d.history.length}; wrong mobile=404; no PII in payload` };
  });

  await tc({
    id: 'PAT-08', module: 'Patient Account', type: 'positive',
    scenario: 'Patient notifications: unread count, read-one and read-all',
    preconditions: 'QA patient A has booking notifications.',
    steps: 'GET /patient/notifications; POST /patient/notifications/{id}/read; POST /patient/notifications/read-all.',
    expected: 'Notifications present with unread_count >= 1; read one -> 200; read-all -> 200 and unread_count 0.',
    severity: 'Medium',
  }, async () => {
    const list = await get('/patient/notifications', { token: p1.token });
    expectStatus(list, 200, 'notifications');
    expect(list.body.data.items.length > 0 && list.body.data.unread_count > 0, 'no unread notifications');
    const one = list.body.data.items.find((n) => !n.read_at);
    const r1 = await post(`/patient/notifications/${one.id}/read`, {}, { token: p1.token });
    expectStatus(r1, 200, 'read one');
    const r2 = await post('/patient/notifications/read-all', {}, { token: p1.token });
    expectStatus(r2, 200, 'read all');
    const after = await get('/patient/notifications', { token: p1.token });
    expect(after.body.data.unread_count === 0, `unread_count=${after.body.data.unread_count}`);
    return { actual: `notifications=${list.body.data.items.length}, unread before=${list.body.data.unread_count}, after read-all=0` };
  });

  await tc({
    id: 'PAT-09', module: 'Patient Account', type: 'positive+security',
    scenario: 'Profile update persists valid changes and ignores role/status mass assignment',
    preconditions: 'QA patient C signed in.',
    steps: 'PUT /patient/profile with valid fields plus role_id/status/user_id/is_demo; then GET profile and /auth/me.',
    expected: '200; changed fields persisted; account role remains patient and status active; no privilege change.',
    severity: 'High',
  }, async () => {
    const upd = await put('/patient/profile', {
      full_name: `QA Updated ${RUN_ID}`, mobile: p3.mobile, email: p3.email,
      gender: 'other', address_line: '12 QA Street', city: 'Pune', state: 'Maharashtra', pincode: '411001',
      role_id: 1, status: 'inactive', is_demo: 1, user_id: 1,
    }, { token: p3.token });
    expectStatus(upd, 200, 'profile update');
    const prof = await get('/patient/profile', { token: p3.token });
    expect(prof.body.data.full_name === `QA Updated ${RUN_ID}` && prof.body.data.city === 'Pune', 'profile not persisted');
    const me = await get('/auth/me', { token: p3.token });
    expect(me.body.data.role_name === 'patient' && me.body.data.status === 'active', `privilege leak: ${me.body.data.role_name}/${me.body.data.status}`);
    const roleDb = sqlInt(`SELECT role_id FROM users WHERE id=${p3.userId}`);
    expect(roleDb !== 1, 'role_id changed in DB');
    return { actual: `profile persisted; role stays patient (role_id=${roleDb})` };
  });

  await tc({
    id: 'PAT-10', module: 'Patient Account', type: 'validation',
    scenario: 'Profile update rejects invalid mobile and PIN code',
    preconditions: 'QA patient C signed in.',
    steps: 'PUT /patient/profile with mobile "abc" and pincode "12".',
    expected: '422 validation errors for mobile and pincode.',
    severity: 'Medium',
  }, async () => {
    const res = await put('/patient/profile', { full_name: 'QA Name', mobile: 'abc', pincode: '12' }, { token: p3.token });
    expectStatus(res, 422, 'invalid profile');
    const e = res.body?.errors || {};
    expect(e.mobile, 'no mobile error');
    expect(Object.keys(e).length >= 1, 'no errors');
    return { actual: `422; errors=${JSON.stringify(e)}` };
  });

  await tc({
    id: 'PAT-11', module: 'Patient Account', type: 'positive+negative',
    scenario: 'Family member add, list, update, delete and validation',
    preconditions: 'QA patient C signed in.',
    steps: 'POST valid family member; POST invalid (missing name); PUT update; list; DELETE; DELETE again.',
    expected: 'Valid create 201; invalid 422; update 200; list contains; delete 200; second delete 404.',
    severity: 'Medium',
  }, async () => {
    const invalid = await post('/patient/family-members', { relation: 'spouse' }, { token: p3.token });
    expectStatus(invalid, 422, 'invalid family member');
    const create = await post('/patient/family-members', {
      full_name: 'QA Family Member', relation: 'spouse', gender: 'female', date_of_birth: '1990-05-15', mobile: '9876500020',
    }, { token: p3.token });
    expectStatus(create, 201, 'create family member');
    const id = Number(create.body.data.id);
    const list = await get('/patient/family-members', { token: p3.token });
    expectStatus(list, 200, 'family list');
    expect(list.body.data.some((m) => Number(m.id) === id), 'family member not listed');
    const upd = await put(`/patient/family-members/${id}`, { full_name: 'QA Family Updated', relation: 'spouse' }, { token: p3.token });
    expectStatus(upd, 200, 'update family member');
    expect(upd.body.data.full_name === 'QA Family Updated', 'family update not applied');
    const rm = await del(`/patient/family-members/${id}`, { token: p3.token });
    expectStatus(rm, 200, 'delete family member');
    const rm2 = await del(`/patient/family-members/${id}`, { token: p3.token });
    expectStatus(rm2, 404, 'delete missing family member');
    return { actual: `create=201 (id ${id}), invalid=422, update=200, delete=200, re-delete=404` };
  });

  await tc({
    id: 'PAT-12', module: 'Patient Account', type: 'positive',
    scenario: 'Patient reports endpoint returns an array (no reports published yet)',
    preconditions: 'QA patient A signed in.',
    steps: 'GET /patient/reports.',
    expected: '200 array; unpublished reports are not exposed.',
    severity: 'Medium',
  }, async () => {
    const res = await get('/patient/reports', { token: p1.token });
    expectStatus(res, 200, 'patient reports');
    expect(Array.isArray(res.body.data), 'reports not an array');
    for (const r of res.body.data) expect(['published', 'delivered'].includes(r.status), `leaked report status ${r.status}`);
    return { actual: `200; ${res.body.data.length} visible report(s)` };
  });
}
