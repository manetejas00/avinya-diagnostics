// Public catalogue, CMS content, cart quote, contact and meta tests.
import {
  tc, get, post, expect, expectStatus, findHomeCollectionTest, istDate, ctx, sql, pageItems, pageMeta,
} from './lib.mjs';

export async function runPublicSuite() {
  const homeTest = await findHomeCollectionTest();
  ctx.homeTest = homeTest;

  await tc({
    id: 'PUB-01', module: 'System', type: 'positive',
    scenario: 'Health endpoint reports API status',
    preconditions: 'API server running.',
    steps: 'GET /health.',
    expected: '200 with success=true and status=ok.',
    severity: 'High',
  }, async () => {
    const res = await get('/health');
    expectStatus(res, 200, 'health');
    expect(res.body.data.status === 'ok', `status=${res.body.data.status}`);
    return { actual: `200 status=ok, php=${res.body.data.php_version}`, evidence: `rt=${res.ms}ms` };
  });

  await tc({
    id: 'PUB-02', module: 'Home', type: 'positive',
    scenario: 'Home payload returns settings, categories, popular tests, packages and FAQs',
    preconditions: 'Catalogue seeded.',
    steps: 'GET /public/home.',
    expected: '200; keys present; settings.home_collection_enabled is boolean true; categories/tests arrays.',
    severity: 'High',
  }, async () => {
    const res = await get('/public/home');
    expectStatus(res, 200, 'home');
    const d = res.body.data;
    for (const k of ['settings', 'categories', 'popular_tests', 'packages', 'popular_packages', 'faqs']) {
      expect(d[k] !== undefined, `missing key ${k}`);
    }
    expect(d.settings.home_collection_enabled === true, `home_collection_enabled=${JSON.stringify(d.settings.home_collection_enabled)}`);
    expect(Array.isArray(d.categories) && d.categories.length > 0, 'no categories');
    expect(Array.isArray(d.popular_tests) && d.popular_tests.length > 0, 'no popular tests');
    expect(!JSON.stringify(d.settings).toLowerCase().includes('password'), 'sensitive key in public settings');
    return { actual: `200; ${d.categories.length} categories, ${d.popular_tests.length} popular tests, ${d.faqs.length} faqs`, evidence: `rt=${res.ms}ms, bytes=${res.bytes}` };
  });

  await tc({
    id: 'PUB-03', module: 'Catalogue', type: 'positive',
    scenario: 'Public categories list only active categories',
    preconditions: 'Seeded categories.',
    steps: 'GET /public/categories.',
    expected: '200; array of active categories with id/name/slug.',
    severity: 'Medium',
  }, async () => {
    const res = await get('/public/categories');
    expectStatus(res, 200, 'categories');
    const list = res.body.data;
    expect(Array.isArray(list) && list.length > 0, 'empty categories');
    for (const c of list) {
      expect(c.id && c.name && c.slug, 'category missing fields');
    }
    return { actual: `200; ${list.length} categories` };
  });

  await tc({
    id: 'PUB-04', module: 'Catalogue', type: 'positive',
    scenario: 'Public test listing returns items with pagination metadata',
    preconditions: 'Active tests exist.',
    steps: 'GET /public/tests?per_page=12&page=1.',
    expected: '200; items array, pagination total/page/per_page/last_page; prices are numeric strings/numbers.',
    severity: 'High',
  }, async () => {
    const res = await get('/public/tests?per_page=12&page=1');
    expectStatus(res, 200, 'tests');
    const d = pageItems(res);
    expect(Array.isArray(d) && d.length > 0 && d.length <= 12, `items=${d?.length}`);
    const p = pageMeta(res);
    expect(p && Number(p.total) >= d.length, 'pagination missing');
    expect(d[0].price !== undefined && d[0].name && d[0].code, 'test fields missing');
    ctx.firstTestsPage = d;
    return { actual: `200; ${d.length} items of ${p.total} (per_page=${p.per_page})`, evidence: `rt=${res.ms}ms` };
  });

  await tc({
    id: 'PUB-05', module: 'Catalogue', type: 'positive',
    scenario: 'Search filter returns matching tests only',
    preconditions: 'A known test exists in catalogue.',
    steps: 'GET /public/tests?search=<token from a test name>.',
    expected: '200; every returned test matches the token in name/code/description.',
    severity: 'Medium',
  }, async () => {
    const token = String(homeTest.name).split(/[\s-(/]/)[0];
    const res = await get(`/public/tests?search=${encodeURIComponent(token)}&per_page=50`);
    expectStatus(res, 200, 'search');
    const items = pageItems(res);
    expect(items.length > 0, `no results for "${token}"`);
    const re = new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    for (const t of items) {
      expect(re.test(`${t.name} ${t.code} ${t.description || ''}`), `non-matching item returned: ${t.name}`);
    }
    return { actual: `search "${token}" -> ${items.length} matching tests` };
  });

  await tc({
    id: 'PUB-06', module: 'Catalogue', type: 'positive',
    scenario: 'Category filter (slug) returns only tests in that category',
    preconditions: 'Category slug available.',
    steps: 'GET /public/categories then /public/tests?category=<slug>.',
    expected: '200; every item belongs to the selected category.',
    severity: 'Medium',
  }, async () => {
    const cats = (await get('/public/categories')).body.data;
    let picked = null;
    for (const c of cats) {
      const r = await get(`/public/tests?category=${encodeURIComponent(c.slug)}&per_page=50`);
      if (r.status === 200 && pageItems(r).length > 0) { picked = { c, items: pageItems(r) }; break; }
    }
    expect(picked, 'no category returned tests');
    for (const t of picked.items) {
      expect(t.category_slug === picked.c.slug, `item ${t.name} has slug ${t.category_slug}`);
    }
    return { actual: `category "${picked.c.slug}" -> ${picked.items.length} tests` };
  });

  await tc({
    id: 'PUB-07', module: 'Catalogue', type: 'positive',
    scenario: 'Price sorting ascending and descending returns ordered prices',
    preconditions: 'At least 2 active tests.',
    steps: 'GET /public/tests?sort=price_asc and sort=price_desc.',
    expected: 'Ascending prices non-decreasing; descending prices non-increasing.',
    severity: 'Medium',
  }, async () => {
    const asc = pageItems(await get('/public/tests?sort=price_asc&per_page=50')).map((t) => Number(t.price));
    const desc = pageItems(await get('/public/tests?sort=price_desc&per_page=50')).map((t) => Number(t.price));
    expect(asc.length > 1, 'not enough tests');
    for (let i = 1; i < asc.length; i++) expect(asc[i] >= asc[i - 1], `asc broke at ${i}: ${asc[i - 1]} > ${asc[i]}`);
    for (let i = 1; i < desc.length; i++) expect(desc[i] <= desc[i - 1], `desc broke at ${i}: ${desc[i - 1]} < ${desc[i]}`);
    return { actual: `asc first=${asc[0]} last=${asc[asc.length - 1]}; desc first=${desc[0]} last=${desc[desc.length - 1]}` };
  });

  await tc({
    id: 'PUB-08', module: 'Catalogue', type: 'positive',
    scenario: 'Popular and home-collection filters return only eligible tests',
    preconditions: 'Catalogue seeded.',
    steps: 'GET /public/tests?popular=1 and ?home_collection=1.',
    expected: 'Every returned test has is_popular=1 / home_collection_available=1 respectively.',
    severity: 'Medium',
  }, async () => {
    const pop = await get('/public/tests?popular=1&per_page=50');
    expectStatus(pop, 200, 'popular');
    for (const t of pageItems(pop)) expect(Number(t.is_popular) === 1, `${t.name} not popular`);
    const hc = await get('/public/tests?home_collection=1&per_page=50');
    expectStatus(hc, 200, 'home collection');
    expect(pageItems(hc).length > 0, 'no home collection tests');
    for (const t of pageItems(hc)) expect(Number(t.home_collection_available) === 1, `${t.name} not home collection`);
    return { actual: `popular=${pageItems(pop).length}, home_collection=${pageItems(hc).length}` };
  });

  await tc({
    id: 'PUB-09', module: 'Catalogue', type: 'boundary',
    scenario: 'Pagination returns distinct pages and an empty out-of-range page',
    preconditions: 'At least 6 active tests.',
    steps: 'GET /public/tests?per_page=5&page=1, page=2, page=9999 and per_page=500.',
    expected: 'Pages 1 and 2 differ; page 9999 -> 200 with empty items; per_page capped.',
    severity: 'Medium',
  }, async () => {
    const p1 = await get('/public/tests?per_page=5&page=1');
    const p2 = await get('/public/tests?per_page=5&page=2');
    expect(pageItems(p1).length === 5 && pageItems(p2).length > 0, 'page sizes wrong');
    const ids1 = pageItems(p1).map((t) => String(t.id)).join(',');
    const ids2 = pageItems(p2).map((t) => String(t.id)).join(',');
    expect(ids1 !== ids2, 'page 1 and page 2 identical');
    expect(ids1.split(',').every((id) => !ids2.split(',').includes(id)), 'pages overlap');
    const p999 = await get('/public/tests?per_page=5&page=9999');
    expectStatus(p999, 200, 'out of range page');
    expect(pageItems(p999).length === 0, 'out-of-range page returned items');
    const big = await get('/public/tests?per_page=500');
    expectStatus(big, 200, 'large per_page');
    expect(Number(pageMeta(big).per_page) <= 100, `per_page not capped: ${pageMeta(big).per_page}`);
    return { actual: `page1=${pageItems(p1).length}, page2=${pageItems(p2).length}, page9999=0, per_page(500)->${pageMeta(big).per_page}` };
  });

  await tc({
    id: 'PUB-10', module: 'Catalogue', type: 'positive',
    scenario: 'Test detail page endpoint returns full detail and linked packages',
    preconditions: 'Known active test id.',
    steps: `GET /public/tests/${homeTest.id}.`,
    expected: '200; id/name/code/price/sample_type/report_turnaround_hours; packages array.',
    severity: 'High',
  }, async () => {
    const res = await get(`/public/tests/${homeTest.id}`);
    expectStatus(res, 200, 'test detail');
    const d = res.body.data;
    expect(Number(d.id) === Number(homeTest.id), 'wrong id');
    for (const k of ['name', 'code', 'price', 'sample_type', 'report_turnaround_hours', 'what_it_does', 'preparation_instructions']) {
      expect(d[k] !== undefined, `missing ${k}`);
    }
    expect(Array.isArray(d.packages), 'packages array missing');
    return { actual: `200; ${d.name} (${d.code}) price=${d.price}, packages=${d.packages.length}` };
  });

  await tc({
    id: 'PUB-11', module: 'Catalogue', type: 'negative',
    scenario: 'Test detail for a non-existent id returns 404',
    preconditions: 'None.',
    steps: 'GET /public/tests/99999999.',
    expected: '404 Test not found.',
    severity: 'Medium',
  }, async () => {
    const res = await get('/public/tests/99999999');
    expectStatus(res, 404, 'missing test');
    return { actual: `404 ${res.body?.message}` };
  });

  await tc({
    id: 'PUB-12', module: 'Packages', type: 'positive',
    scenario: 'Public packages list is an array and unknown package id returns 404',
    preconditions: 'API running.',
    steps: 'GET /public/packages; GET /public/packages/99999999.',
    expected: '200 array (may be empty); 404 for unknown package.',
    severity: 'Medium',
  }, async () => {
    const list = await get('/public/packages');
    expectStatus(list, 200, 'packages');
    expect(Array.isArray(list.body.data), 'packages is not an array');
    const missing = await get('/public/packages/99999999');
    expectStatus(missing, 404, 'missing package');
    return { actual: `200 packages=${list.body.data.length}; unknown package=404` };
  });

  await tc({
    id: 'PUB-13', module: 'FAQs', type: 'positive',
    scenario: 'Public FAQs return active questions with answers',
    preconditions: 'FAQs seeded.',
    steps: 'GET /public/faqs.',
    expected: '200; non-empty array; each has question and answer.',
    severity: 'Low',
  }, async () => {
    const res = await get('/public/faqs');
    expectStatus(res, 200, 'faqs');
    expect(Array.isArray(res.body.data) && res.body.data.length > 0, 'no faqs');
    for (const f of res.body.data) expect(f.question && f.answer, 'faq missing fields');
    return { actual: `200; ${res.body.data.length} faqs` };
  });

  await tc({
    id: 'PUB-14', module: 'Booking', type: 'boundary',
    scenario: 'Time-slot availability validates date input and returns slot capacity',
    preconditions: 'Active time slots configured.',
    steps: 'GET /public/time-slots with missing date, invalid date, and a valid future date.',
    expected: 'Missing/invalid -> 4xx (400/422); valid -> 200 with slots containing remaining/max_appointments.',
    severity: 'Medium',
  }, async () => {
    const bad = await get('/public/time-slots?date=2026-13-99');
    expect([400, 422].includes(bad.status), `invalid date returned ${bad.status}`);
    const empty = await get('/public/time-slots?date=');
    expect([400, 422].includes(empty.status), `empty date returned ${empty.status}`);
    const date = istDate(3);
    const ok = await get(`/public/time-slots?date=${date}`);
    expectStatus(ok, 200, 'valid date');
    const slots = ok.body.data.slots;
    expect(Array.isArray(slots) && slots.length > 0, 'no slots');
    for (const s of slots) expect(s.remaining !== undefined && s.max_appointments !== undefined && s.label, 'slot fields missing');
    return { actual: `invalid=${bad.status}, empty=${empty.status}, valid(${date})=${slots.length} slots`, evidence: `remaining=${slots.map((s) => s.remaining).join('/')}` };
  });

  await tc({
    id: 'PUB-15', module: 'Cart', type: 'positive',
    scenario: 'Cart validation quotes an existing test and rejects invalid payloads',
    preconditions: 'Active test exists.',
    steps: 'POST /public/cart/validate with the test; with 51 test ids; with non-array items.',
    expected: 'Valid -> 200 with quoted item and total; 51 ids -> 422; non-array -> 422.',
    severity: 'High',
  }, async () => {
    const ok = await post('/public/cart/validate', { test_ids: [Number(homeTest.id)], package_ids: [] });
    expectStatus(ok, 200, 'cart validate');
    const d = ok.body.data;
    expect(Array.isArray(d.items) && d.items.length === 1, 'quoted items missing');
    expect(Number(d.items[0].price) === Number(homeTest.price), `quoted price ${d.items[0].price} != ${homeTest.price}`);
    expect(Number(d.subtotal) === Number(homeTest.price) && Number(d.item_count) === 1, `subtotal=${d.subtotal}, item_count=${d.item_count}`);
    const tooMany = await post('/public/cart/validate', { test_ids: Array.from({ length: 51 }, (_, i) => i + 1), package_ids: [] });
    expectStatus(tooMany, 422, 'too many items');
    const badShape = await post('/public/cart/validate', { test_ids: 'abc', package_ids: null });
    expectStatus(badShape, 422, 'invalid shape');
    const missing = await post('/public/cart/validate', { test_ids: [99999999], package_ids: [] });
    expectStatus(missing, 200, 'missing item quote');
    expect((missing.body.data.missing || []).length === 1, 'missing item not reported');
    return { actual: `valid subtotal=${d.subtotal}, item_count=${d.item_count}; 51 items=422; invalid shape=422; unknown item reported as missing` };
  });

  await tc({
    id: 'PUB-16', module: 'Payments', type: 'integration',
    scenario: 'Public meta advertises payment simulation mode and the three QA methods',
    preconditions: 'Local .env has PAYMENT_MODE=simulation and APP_ENV!=production.',
    steps: 'GET /public/meta.',
    expected: 'payment_simulation=true, payment_mode=simulation; payment_methods include cod, card, online.',
    severity: 'High',
  }, async () => {
    const res = await get('/public/meta');
    expectStatus(res, 200, 'meta');
    const d = res.body.data;
    expect(d.payment_simulation === true, `payment_simulation=${d.payment_simulation}`);
    expect(d.payment_mode === 'simulation', `payment_mode=${d.payment_mode}`);
    const values = (d.payment_methods || []).map((m) => m.value);
    for (const m of ['cod', 'card', 'online', 'cash', 'pay_at_lab']) expect(values.includes(m), `missing method ${m}`);
    expect(!/password|secret|smtp/i.test(JSON.stringify(d)), 'possible sensitive key in public meta');
    return { actual: `simulation=${d.payment_simulation}; methods=${values.join(',')}` };
  });

  await tc({
    id: 'PUB-17', module: 'Contact', type: 'validation',
    scenario: 'Contact form rejects empty/invalid payloads',
    preconditions: 'Contact rate limit available (5 per 10 min per IP).',
    steps: 'POST /public/contact with empty body, invalid email, and too-short message.',
    expected: '422 with field errors for each invalid submission.',
    severity: 'Medium',
  }, async () => {
    const a = await post('/public/contact', {});
    expectStatus(a, 422, 'empty contact');
    const b = await post('/public/contact', { name: 'QA', email: 'bad-email', subject: 'QA', message: 'This is a long enough message.' });
    expectStatus(b, 422, 'invalid email contact');
    expect(b.body?.errors?.email, 'email error missing');
    const c = await post('/public/contact', { name: 'QA', email: 'qa@example.test', subject: 'QA', message: 'short' });
    expectStatus(c, 422, 'short message contact');
    return { actual: `empty=422, invalid email=422, short message=422` };
  });

  await tc({
    id: 'PUB-18', module: 'Contact', type: 'positive',
    scenario: 'Valid contact enquiry is stored and returns confirmation',
    preconditions: 'Contact rate limit available.',
    steps: 'POST /public/contact with valid data.',
    expected: '201 with id; row exists in contact_messages with status new.',
    severity: 'High',
  }, async () => {
    const subject = `QA Enquiry ${ctx.runLabel || 'RUN'}`;
    const res = await post('/public/contact', {
      name: 'QA Contact User', email: `qa.contact.${Date.now()}@example.test`, phone: '9876500010',
      subject, message: 'This is an automated QA enquiry message for verification purposes.',
    });
    expectStatus(res, 201, 'valid contact');
    const id = Number(res.body.data.id);
    expect(id > 0, 'no id returned');
    ctx.created.contactMessages.push(id);
    const row = sql(`SELECT status, subject FROM contact_messages WHERE id=${id}`);
    expect(row.includes('new'), `unexpected DB row: ${row}`);
    return { actual: `201; contact message id=${id} stored`, evidence: `subject="${subject}"` };
  });

  await tc({
    id: 'PUB-19', module: 'Tracking', type: 'validation',
    scenario: 'Public tracking validates input and hides details for wrong mobile',
    preconditions: 'None.',
    steps: 'GET /public/track/INVALID without mobile; GET /public/track/TPL-0000-000000?mobile=9876543210.',
    expected: '422 for missing/short input; 404 for unknown reference.',
    severity: 'Medium',
  }, async () => {
    const a = await get('/public/track/INVALID?mobile=123');
    expectStatus(a, 422, 'invalid track input');
    const b = await get('/public/track/TPL-0000-000000?mobile=9876543210');
    expectStatus(b, 404, 'unknown ref');
    return { actual: `invalid input=${a.status}, unknown ref=${b.status}` };
  });

  await tc({
    id: 'PUB-20', module: 'API', type: 'negative',
    scenario: 'Unknown API route returns a JSON 404 (no stack trace)',
    preconditions: 'API running.',
    steps: 'GET /api/does-not-exist.',
    expected: '404 JSON with generic message, no PHP stack trace/file paths.',
    severity: 'Low',
  }, async () => {
    const res = await get('/does-not-exist');
    expectStatus(res, 404, 'unknown route');
    expect(!/Stack trace|\.php on line|Fatal error/i.test(res.text), 'debug output leaked in 404 response');
    return { actual: `404; body="${res.text.slice(0, 120)}"` };
  });
}
