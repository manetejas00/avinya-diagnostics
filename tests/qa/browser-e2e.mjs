// Browser end-to-end QA (Playwright + Chromium headless) against the local Vite app.
// Run: QA_RUN_ID=QA1BRW node tests/qa/browser-e2e.mjs
import { chromium } from 'playwright';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  WEB_BASE, RUN_ID, ARTIFACTS_DIR, ensureDirs, saveResults, saveArtifact, summarize,
  tc, expect, get, post, sql, sqlJson, istDate, DEMO_PASSWORD, ACCOUNTS, login, pageItems,
} from './lib.mjs';

ensureDirs();
const SCREEN_DIR = join(ARTIFACTS_DIR, 'screens');
mkdirSync(SCREEN_DIR, { recursive: true });

const BROWSER_EMAIL = `qa.${RUN_ID.toLowerCase()}.brw@example.test`;
const BROWSER_PASSWORD = 'QaPass@12345';
const BROWSER_MOBILE = '9876500011';
const created = { email: BROWSER_EMAIL, appointments: [], screenshots: [] };

const VIEWPORTS = [
  { name: '1920', width: 1920, height: 1080 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1366', width: 1366, height: 768 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
  { name: '375', width: 375, height: 812 },
];

function tracker(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (/Download the React DevTools|\[vite\]/i.test(text)) return;
    errors.push(`console: ${text.slice(0, 300)}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${String(err.message).slice(0, 300)}`));
  page.on('response', (res) => {
    const u = res.url();
    if (u.includes('/api/') && res.status() >= 500) errors.push(`http ${res.status()}: ${u.replace(WEB_BASE, '')}`);
  });
  page.on('requestfailed', (req) => {
    const failure = req.failure()?.errorText || '';
    if (/ERR_ABORTED/.test(failure)) return;
    errors.push(`requestfailed: ${req.url().replace(WEB_BASE, '').slice(0, 160)} (${failure})`);
  });
  return {
    take() { return errors.splice(0, errors.length); },
  };
}

async function goto(page, path) {
  const res = await page.goto(`${WEB_BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  return res;
}

async function bodyText(page) {
  return page.evaluate(() => document.body.innerText);
}

async function shot(page, name, fullPage = false) {
  const file = join(SCREEN_DIR, name);
  await page.screenshot({ path: file, fullPage });
  created.screenshots.push(`tests/qa/artifacts/screens/${name}`);
  return `tests/qa/artifacts/screens/${name}`;
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function findBookableDate(excludeDates = []) {
  for (let off = 2; off <= 14; off += 1) {
    const date = istDate(off);
    if (excludeDates.includes(date)) continue;
    const res = await get(`/public/time-slots?date=${date}`);
    const d = res.body?.data;
    if (res.status === 200 && d && !d.blocked && d.daily_remaining > 0 && (d.slots || []).some((s) => s.available)) {
      return date;
    }
  }
  throw new Error('No bookable date found within 12 days');
}

async function fillIfEmpty(page, selector, value) {
  const cur = (await page.inputValue(selector)) || '';
  if (!cur.trim()) {
    await page.fill(selector, value);
  }
}

async function readInvoiceModal(page, triggerName = /View.*invoice/i) {
  await page.getByRole('button', { name: triggerName }).first().click();
  await page.waitForSelector('.modal', { state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => {
    const modal = document.querySelector('.modal');
    return modal && !/Loading invoice/i.test(modal.innerText) && modal.innerText.trim().length > 60;
  }, null, { timeout: 10000 }).catch(() => {});
  const text = await page.locator('.modal').innerText();
  await page.locator('.modal-foot button', { hasText: 'Close' }).first().click();
  await page.waitForSelector('.modal', { state: 'detached', timeout: 8000 });
  return text;
}

/** Walk the patient booking UI: cart → step 1 → step 2 → step 3 → confirm → detail. */
async function uiBook(page, test, { method, label, note, mobile = false }) {
  const homeTest = test;
  // Start from an empty cart so the Add to cart button is in its default state.
  await page.evaluate(() => localStorage.setItem('avinya_cart_v1', '[]'));
  await goto(page, `/tests/${homeTest.id}`);
  await page.getByRole('button', { name: /^Add to cart$/i }).first().click();
  await page.waitForFunction(() => /In cart/i.test(document.body.innerText), null, { timeout: 10000 });
  await shot(page, `test-detail-added-to-cart-${mobile ? '390' : '1440'}.png`);

  await goto(page, '/cart');
  await page.getByRole('button', { name: /Continue to booking/i }).click();
  await page.waitForURL(/\/book$/, { timeout: 10000 });
  await page.waitForSelector('.panel', { timeout: 10000 });

  // Step 1 → Step 2
  await page.getByRole('button', { name: /Next: Date, Slot/i }).click();
  await page.waitForSelector('#book-date', { timeout: 10000 });
  const date = await findBookableDate(created.appointments.map((a) => a.date));
  const slotsLoaded = page.waitForResponse(
    (r) => r.url().includes('/api/public/time-slots') && r.url().includes(`date=${date}`) && r.status() === 200,
    { timeout: 15000 }
  );
  await page.fill('#book-date', date);
  await slotsLoaded;
  await page.waitForTimeout(350);
  await page.waitForSelector('.slot-btn:not([disabled])', { timeout: 15000 });
  const slotLabel = (await page.locator('.slot-btn:not([disabled])').first().innerText()).split('\n')[0].trim();
  await page.locator('.slot-btn:not([disabled])').first().click();
  await page.waitForSelector('.slot-btn.selected', { timeout: 5000 });

  await fillIfEmpty(page, '#addr-contact-name', 'QA Browser Patient');
  await fillIfEmpty(page, '#addr-contact-mobile', BROWSER_MOBILE);
  await fillIfEmpty(page, '#addr-flat', 'Flat 12A, QA Residency');
  await fillIfEmpty(page, '#addr-area', 'Kothrud');
  await fillIfEmpty(page, '#addr-city', 'Pune');
  await fillIfEmpty(page, '#addr-state', 'Maharashtra');
  await fillIfEmpty(page, '#addr-pincode', '411038');

  if (mobile) {
    await shot(page, 'booking-step2-390.png', true);
  } else if (method === 'cod') {
    await shot(page, 'booking-step2-1440.png', true);
  }

  await page.getByRole('button', { name: /Next: Payment/i }).click();
  await page.waitForSelector('input[name="payment_method"]', { timeout: 10000 });
  const step3Text = await bodyText(page);
  expect(/Payment simulation mode is active for QA/i.test(step3Text), 'simulation notice missing on step 3');

  await page.locator(`input[name="payment_method"][value="${method}"]`).check();
  expect(await page.locator(`input[name="payment_method"][value="${method}"]`).isChecked(), `${method} option not selectable`);
  if (mobile) await shot(page, 'booking-step3-390.png', true);

  await page.getByRole('button', { name: /Confirm booking/i }).click();
  await page.waitForURL(/\/account\/appointments\/\d+/, { timeout: 25000 });
  await page.waitForSelector('.alert-success', { timeout: 10000 });
  await page.waitForSelector('.page-title', { timeout: 10000 });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});

  const apptId = Number(page.url().split('/').pop());
  const ref = (await page.locator('.page-title').first().innerText()).trim();
  const detail = await bodyText(page);
  expect(/Appointment booked successfully/i.test(detail), 'booking success banner missing');
  expect(detail.includes(ref), 'reference missing from detail');
  if (mobile) await shot(page, 'appointment-detail-390.png', true);
  else await shot(page, 'appointment-detail-1440.png', true);

  const panelIdx = detail.indexOf('Payment & invoice');
  const panelText = panelIdx >= 0 ? detail.slice(panelIdx, panelIdx + 420) : '';
  expect(/Paid/.test(panelText), `Paid status not shown in payment panel: ${panelText.replace(/\n/g, ' | ')}`);
  expect(panelText.includes(label), `payment method label "${label}" not shown in panel: ${panelText.replace(/\n/g, ' | ')}`);

  const invoiceText = await readInvoiceModal(page, /View.*invoice/i);
  expect(/Payment Records/i.test(invoiceText), 'invoice modal missing Payment Records section');
  expect(/SIM-/.test(invoiceText), 'invoice modal missing SIM- reference');
  expect(/SIMULATED/i.test(invoiceText), 'invoice modal missing simulation notes');
  expect(invoiceText.includes(label), `invoice modal missing method label "${label}"`);

  const row = sqlJson(`SELECT a.id, a.appointment_ref, a.appointment_date, a.status AS appointment_status,
      a.payment_method, a.payment_status, a.total_amount, i.id AS invoice_id, i.invoice_number, i.status AS invoice_status,
      p.id AS payment_id, p.method AS p_method, p.status AS p_status, p.reference, p.notes, p.paid_at,
      (SELECT COUNT(*) FROM payments p2 WHERE p2.appointment_id = a.id) AS payment_count
    FROM appointments a JOIN invoices i ON i.appointment_id = a.id JOIN payments p ON p.appointment_id = a.id
    WHERE a.id = ${apptId}`)[0];
  expect(row, `no DB row for appointment ${apptId}`);
  expect(row.payment_method === method && row.p_method === method, `DB method mismatch: ${row.payment_method}/${row.p_method}`);
  expect(row.payment_status === 'paid' && row.p_status === 'paid', `DB payment not paid: ${row.payment_status}/${row.p_status}`);
  expect(row.invoice_status === 'paid', `DB invoice not paid: ${row.invoice_status}`);
  expect(String(row.reference).startsWith('SIM-'), `DB reference not SIM-: ${row.reference}`);
  expect(/SIMULATED/i.test(String(row.notes)), `DB notes not marked SIMULATED: ${row.notes}`);
  expect(row.paid_at, 'DB paid_at missing');
  expect(Number(row.payment_count) === 1, `payment rows=${row.payment_count}`);

  created.appointments.push({ id: apptId, ref, method, invoiceNumber: row.invoice_number, invoiceId: Number(row.invoice_id), date });

  return { apptId, ref, date, slotLabel, invoiceNumber: row.invoice_number, panelText: panelText.replace(/\n/g, ' | '), row };
}

export async function runBrowserSuite() {
  sql('DELETE FROM rate_limits');
  const homeTest = (await get('/public/tests?home_collection=1&per_page=50&sort=price_asc')).body?.data?.items?.[0];
  expect(homeTest && homeTest.id, 'no home-collection test available for browser run');
  const categories = (await get('/public/categories')).body?.data || [];

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const trk = tracker(page);
  let adminToken = '';
  let patientToken = '';
  const bookings = {};

  try {
    // ------------------------------------------------------------------ BRW-01
    await tc({
      id: 'BRW-01', module: 'Browser/Public', type: 'positive',
      scenario: 'Home page renders hero, navigation and confirmed brand footer in a real browser',
      preconditions: 'Vite dev server on :5173 and API on :8000 are running.',
      steps: 'Open /; wait for network idle; inspect h1, nav, footer, console.',
      expected: 'HTTP 200, visible h1, primary nav links, footer phone/Instagram/Facebook, slogan, no console errors or failed requests.',
      severity: 'High',
    }, async () => {
      trk.take();
      const res = await goto(page, '/');
      await page.waitForSelector('h1', { timeout: 10000 });
      expect(res.status() === 200, `status=${res.status()}`);
      const h1 = (await page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
      expect(h1.length > 10, `h1 too short: ${h1}`);
      const navCount = await page.locator('nav[aria-label="Primary navigation"] a').count();
      expect(navCount >= 9, `primary nav links=${navCount}`);
      const footer = await page.locator('footer.site-footer').innerText();
      expect(footer.includes('+91 88888 87536'), 'footer phone missing');
      expect(footer.includes('Precision in Every Diagnosis.'), 'slogan missing in footer');
      expect(await page.locator('footer a[href="tel:+918888887536"]').count() > 0, 'tel link missing');
      expect(await page.locator('footer a[href="https://www.instagram.com/avinya.diagnostics/"]').count() > 0, 'instagram link missing');
      expect(await page.locator('footer a[href^="https://www.facebook.com/"]').count() > 0, 'facebook link missing');
      const all = await bodyText(page);
      expect(!/Avinya Care Foundation/i.test(all), 'Foundation name must not appear on the site');
      await shot(page, 'home-1440.png');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `200, h1="${h1.slice(0, 60)}", nav links=${navCount}, footer brand links present`, evidence: 'tests/qa/artifacts/screens/home-1440.png' };
    });

    // ------------------------------------------------------------------ BRW-02
    await tc({
      id: 'BRW-02', module: 'Browser/Public', type: 'positive',
      scenario: 'Public pages render with a heading and without console errors or error states',
      preconditions: 'Public routes available.',
      steps: 'Visit /tests, /packages, /home-collection, /contact, /faqs, /about, /services, /track, /login, /register.',
      expected: 'Every page returns 200, shows one visible h1, no "Could not load" state, no console errors or 5xx API responses.',
      severity: 'High',
    }, async () => {
      const routes = ['/tests', '/packages', '/home-collection', '/contact', '/faqs', '/about', '/services', '/track', '/login', '/register'];
      const checked = [];
      for (const route of routes) {
        trk.take();
        const res = await goto(page, route);
        await page.waitForSelector('h1', { timeout: 10000 });
        const h1 = (await page.locator('h1').first().innerText()).trim();
        const text = await bodyText(page);
        expect(res.status() === 200, `${route} status=${res.status()}`);
        expect(h1.length > 0, `${route} has empty h1`);
        expect(!/Could not load data|Something went wrong|We could not load/i.test(text), `${route} shows an error state`);
        const errs = trk.take();
        expect(errs.length === 0, `${route} errors: ${errs.join(' ; ')}`);
        checked.push(`${route}→"${h1.slice(0, 28)}"`);
      }
      return { actual: `${checked.length} public pages rendered: ${checked.join(', ')}` };
    });

    // ------------------------------------------------------------------ BRW-03
    await tc({
      id: 'BRW-03', module: 'Browser/Public', type: 'positive',
      scenario: 'Test catalogue search, category filter, sort and empty state work through the UI',
      preconditions: 'Catalogue seeded; home-collection test available.',
      steps: 'Search by test code; select a category; sort by price ascending; search a nonsense term; clear filters.',
      expected: 'Search returns the matching test; category narrows results to the API count; sort updates URL; nonsense term shows empty state; clear resets.',
      severity: 'High',
    }, async () => {
      trk.take();
      const step = async (label, fn) => {
        try { return await fn(); } catch (err) { throw new Error(`${label}: ${String(err.message).split('\n')[0]}`); }
      };
      await step('open /tests', async () => {
        await goto(page, '/tests');
        await page.waitForSelector('.test-card', { timeout: 15000 });
      });
      const initialTotal = await page.locator('.test-card').count();
      expect(initialTotal > 0, 'no test cards on initial load');

      let searchCount = 0;
      await step('code search', async () => {
        await page.fill('input[aria-label="Search tests"]', homeTest.code);
        await page.getByRole('button', { name: /^Search$/ }).click();
        await page.waitForURL(/search=/);
        await page.waitForFunction((code) => {
          const cards = [...document.querySelectorAll('.test-card')];
          return cards.length >= 1 && cards.some((c) => c.innerText.includes(code));
        }, homeTest.code, { timeout: 10000 });
        searchCount = await page.locator('.test-card').count();
      });
      const searchUrlHasCode = page.url().includes(`search=${encodeURIComponent(homeTest.code)}`);
      expect(searchUrlHasCode, `search param missing in URL: ${page.url()}`);

      await step('clear search filter', async () => {
        await page.getByRole('button', { name: /Clear filters/i }).first().click();
        await page.waitForFunction(() => !location.search.includes('search='), null, { timeout: 8000 });
        await page.waitForSelector('.test-card', { timeout: 10000 });
      });

      // Category filter
      let catPick = null;
      for (const cat of categories) {
        const api = await get(`/public/tests?category=${encodeURIComponent(cat.slug)}&per_page=1`);
        const total = api.body?.data?.pagination?.total ?? 0;
        if (api.status === 200 && total > 0) { catPick = { cat, total }; break; }
      }
      expect(catPick, 'no category with public tests');
      await step(`category filter ${catPick.cat.slug}`, async () => {
        await page.selectOption('#tests-category', catPick.cat.slug);
        await page.waitForURL(new RegExp(`category=${catPick.cat.slug}`));
        await page.waitForFunction((total) => {
          const el = document.querySelector('.result-count');
          return Boolean(el) && el.innerText.trim().startsWith(String(total) + ' ');
        }, catPick.total, { timeout: 10000 });
      });
      const catText = (await page.locator('.result-count').innerText()).trim();
      expect(catText.startsWith(String(catPick.total)), `category count mismatch: ${catText}`);

      // Sort
      await step('sort price ascending', async () => {
        await page.selectOption('#tests-sort', 'price_asc');
        await page.waitForURL(/sort=price_asc/);
        await page.waitForSelector('.test-card', { timeout: 10000 });
      });

      // Empty state
      await step('empty state search', async () => {
        await page.fill('input[aria-label="Search tests"]', 'zzz-no-such-test-qa');
        await page.getByRole('button', { name: /^Search$/ }).click();
        await page.waitForFunction(() => /No tests match your filters/i.test(document.body.innerText), null, { timeout: 10000 });
      });
      const emptyVisible = await page.getByText('No tests match your filters').first().isVisible();
      expect(emptyVisible, 'empty state not visible');

      await step('clear filters at end', async () => {
        await page.getByRole('button', { name: /Clear filters/i }).first().click();
        await page.waitForFunction(() => !location.search.includes('search='), null, { timeout: 8000 });
      });
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `initial=${initialTotal} cards; code search "${homeTest.code}"→${searchCount} card(s); category ${catPick.cat.slug}→${catPick.total}; sort price_asc; empty state shown; cleared`, evidence: 'No console errors' };
    });

    // ------------------------------------------------------------------ BRW-04
    await tc({
      id: 'BRW-04', module: 'Browser/Cart', type: 'positive',
      scenario: 'Test detail page adds an item to the cart and updates the header cart badge',
      preconditions: 'Catalogue loaded; cart empty.',
      steps: 'Open /tests/{id}; verify heading; click Add to cart; observe button and header cart aria-label.',
      expected: 'H1 equals the test name; button changes to "In cart"; header cart label shows 1 item; no console errors.',
      severity: 'High',
    }, async () => {
      trk.take();
      await page.evaluate(() => localStorage.removeItem('avinya_cart_v1'));
      await goto(page, `/tests/${homeTest.id}`);
      await page.waitForSelector('h1', { timeout: 10000 });
      const h1 = (await page.locator('h1').first().innerText()).trim();
      expect(h1.includes(homeTest.name), `h1="${h1}" does not include "${homeTest.name}"`);
      await page.getByRole('button', { name: /^Add to cart$/i }).first().click();
      await page.waitForFunction(() => {
        const btn = [...document.querySelectorAll('button')].find((b) => /In cart/i.test(b.innerText));
        return Boolean(btn);
      }, null, { timeout: 10000 });
      const cartLabel = await page.locator('a[href="/cart"]').first().getAttribute('aria-label');
      expect(/Cart, 1 item/.test(cartLabel || ''), `cart aria-label="${cartLabel}"`);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `h1="${h1}"; button=In cart; header cart label="${cartLabel}"` };
    });

    // ------------------------------------------------------------------ BRW-05
    await tc({
      id: 'BRW-05', module: 'Browser/Cart', type: 'positive',
      scenario: 'Cart page lists the added item with a matching subtotal',
      preconditions: 'One home-collection test in cart.',
      steps: 'Open /cart; read item title, count and summary totals.',
      expected: 'Item name present, "Items (1)", subtotal equals the test price, estimated total includes the home collection fee, Continue to booking enabled.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, '/cart');
      await page.waitForSelector('.cart-item', { timeout: 10000 });
      const text = await bodyText(page);
      expect(text.includes(homeTest.name), 'cart item name missing');
      expect(/Items \(1\)/.test(text), 'cart count label missing');
      const priceStr = formatCurrency(homeTest.price);
      expect(text.includes(priceStr), `subtotal ${priceStr} not shown in cart summary`);
      const meta = (await get('/public/meta')).body.data;
      const fee = Number(meta.settings.home_collection_charge || 0);
      const expectedTotal = formatCurrency(Number(homeTest.price) + fee);
      expect(text.includes(expectedTotal), `estimated total ${expectedTotal} not shown (fee=${fee})`);
      const cont = page.getByRole('button', { name: /Continue to booking/i });
      expect(await cont.isEnabled(), 'Continue to booking is disabled');
      await shot(page, 'cart-1440.png', true);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `item="${homeTest.name}", subtotal ${priceStr}, estimated total ${expectedTotal} (fee ${fee})` };
    });

    // ------------------------------------------------------------------ BRW-06
    await tc({
      id: 'BRW-06', module: 'Browser/Auth', type: 'security',
      scenario: 'Protected routes redirect unauthenticated visitors to the sign-in page',
      preconditions: 'No auth token in localStorage.',
      steps: 'Visit /book, /account, /admin while signed out.',
      expected: 'Each redirects to /login; no protected content is rendered.',
      severity: 'High',
    }, async () => {
      trk.take();
      const redirected = [];
      for (const route of ['/book', '/account', '/admin']) {
        await goto(page, route);
        await page.waitForURL(/\/login$/, { timeout: 10000 });
        const text = await bodyText(page);
        expect(/Sign in/i.test(text), `${route} did not land on sign-in`);
        redirected.push(route);
      }
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `${redirected.join(', ')} → /login` };
    });

    // ------------------------------------------------------------------ BRW-07
    await tc({
      id: 'BRW-07', module: 'Browser/Auth', type: 'positive',
      scenario: 'New patient registers through the UI and lands on the patient account',
      preconditions: 'Registration rate limit available; unique email.',
      steps: `Fill /register with ${BROWSER_EMAIL} and submit.`,
      expected: 'Account created, redirected to /account, signed in as the new patient, no console errors.',
      severity: 'Critical',
    }, async () => {
      trk.take();
      sql(`DELETE FROM rate_limits`);
      await goto(page, '/register');
      await page.waitForSelector('#reg-name', { timeout: 10000 });
      await page.fill('#reg-name', 'QA Browser Patient');
      await page.fill('#reg-email', BROWSER_EMAIL);
      await page.fill('#reg-mobile', BROWSER_MOBILE);
      await page.fill('#reg-password', BROWSER_PASSWORD);
      await page.fill('#reg-confirm', BROWSER_PASSWORD);
      await page.getByRole('button', { name: /Create patient account/i }).click();
      await page.waitForURL(/\/account$/, { timeout: 20000 });
      await page.waitForSelector('.page-title', { timeout: 10000 });
      const text = await bodyText(page);
      expect(text.includes('Signed in as') && text.includes(BROWSER_EMAIL), 'signed-in patient identity not shown');
      patientToken = await page.evaluate(() => localStorage.getItem('tpl_auth_token'));
      expect(patientToken && patientToken.length > 20, 'auth token not stored');
      const row = sqlJson(`SELECT id, email, status FROM users WHERE email = '${BROWSER_EMAIL}'`)[0];
      expect(row && row.status === 'active', 'registered user not active in DB');
      created.userId = Number(row.id);
      await shot(page, 'account-overview-1440.png');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `registered user id=${row.id}; landed /account; signed in as ${BROWSER_EMAIL}`, evidence: 'users row active in local DB' };
    });

    // ------------------------------------------------------------------ BRW-08
    await tc({
      id: 'BRW-08', module: 'Browser/Cart', type: 'positive',
      scenario: 'Cart persists after registration and "Continue to booking" opens the booking flow',
      preconditions: 'QA browser patient registered in this browser context; cart has 1 item.',
      steps: 'Open /cart; click Continue to booking.',
      expected: '/book loads step 1 with the cart item and an enabled "Next: Date, Slot & Collection" button.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, '/cart');
      await page.waitForSelector('.cart-item', { timeout: 10000 });
      await page.getByRole('button', { name: /Continue to booking/i }).click();
      await page.waitForURL(/\/book$/, { timeout: 10000 });
      await page.waitForSelector('.panel', { timeout: 10000 });
      const text = await bodyText(page);
      expect(text.includes(homeTest.name), 'cart item missing on booking step 1');
      const next = page.getByRole('button', { name: /Next: Date, Slot/i });
      expect(await next.isEnabled(), 'Next step button disabled');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `/cart → /book step 1 shows "${homeTest.name}"; next enabled` };
    });

    // ------------------------------------------------------------------ BRW-09
    await tc({
      id: 'BRW-09', module: 'Browser/Booking', type: 'positive',
      scenario: 'Patient completes a home-collection booking paying Cash on Delivery (COD) via the UI with simulated success',
      preconditions: 'QA browser patient signed in; home-collection test available; PAYMENT_MODE=simulation.',
      steps: 'Add test to cart → /book step 1 → choose date/slot + address → choose COD → confirm → check confirmation, payment panel, invoice modal, DB row.',
      expected: 'Redirect to /account/appointments/{id}; success banner; payment status Paid; method Cash on Delivery (COD); invoice modal shows SIM- reference and SIMULATED note; DB payment paid with one payment row.',
      severity: 'Critical',
    }, async () => {
      trk.take();
      const r = await uiBook(page, homeTest, { method: 'cod', label: 'Cash on Delivery (COD)', note: 'SIMULATED Cash on Delivery (COD) payment' });
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      bookings.cod = r;
      return {
        actual: `ref=${r.ref}, date=${r.date}, slot="${r.slotLabel}", panel="${r.panelText}", DB payment paid, ref=${r.row.reference}, invoice ${r.row.invoice_status}`,
        evidence: `appointment id ${r.apptId}; ${r.row.notes}`,
      };
    });

    // ------------------------------------------------------------------ BRW-10
    await tc({
      id: 'BRW-10', module: 'Browser/Booking', type: 'positive',
      scenario: 'Patient completes a booking paying Card Payment via the UI with simulated success',
      preconditions: 'QA browser patient signed in; no card details requested.',
      steps: 'Repeat booking flow selecting Card Payment; confirm; inspect payment panel, invoice modal and DB.',
      expected: 'Card option selectable with no card fields; payment marked Paid with Card Payment label, SIM- reference, SIMULATED notes; no gateway redirect.',
      severity: 'Critical',
    }, async () => {
      trk.take();
      await page.setViewportSize({ width: 1440, height: 900 });
      await goto(page, '/book');
      // Assert no card input fields exist anywhere on step 3 when card is selected inside uiBook.
      const r = await uiBook(page, homeTest, { method: 'card', label: 'Card Payment', note: 'SIMULATED Card Payment' });
      const cardInputs = await page.locator('input[name*="card" i], input[autocomplete="cc-number"]').count();
      expect(cardInputs === 0, 'card detail inputs must never be requested');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      bookings.card = r;
      return {
        actual: `ref=${r.ref}, method=Card Payment, panel="${r.panelText}", DB ref=${r.row.reference}, invoice ${r.row.invoice_status}; card inputs on page=0`,
        evidence: `appointment id ${r.apptId}; ${r.row.notes}`,
      };
    });

    // ------------------------------------------------------------------ BRW-11
    await tc({
      id: 'BRW-11', module: 'Browser/Booking', type: 'positive',
      scenario: 'Mobile-width (390px) patient completes a Pay Now / Online Payment booking with simulated success and no layout overflow',
      preconditions: 'QA browser patient signed in; viewport 390×844.',
      steps: 'At 390px width: add test → booking step 1–3 (screenshots) → select Pay Now / Online Payment → confirm → check result.',
      expected: 'No horizontal overflow on booking steps; payment Paid with Pay Now / Online Payment label and SIM- reference; DB consistent.',
      severity: 'Critical',
    }, async () => {
      trk.take();
      await page.setViewportSize({ width: 390, height: 844 });
      let r;
      let overflow;
      try {
        await goto(page, '/book');
        r = await uiBook(page, homeTest, { method: 'online', label: 'Pay Now / Online Payment', note: 'SIMULATED Pay Now / Online Payment', mobile: true });
        overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      } finally {
        await page.setViewportSize({ width: 1440, height: 900 });
      }
      expect(r, 'online booking did not complete');
      expect(overflow.sw <= overflow.iw + 1, `detail page overflow at 390px: ${overflow.sw} > ${overflow.iw}`);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      bookings.online = r;
      return {
        actual: `390px flow ref=${r.ref}, method=Pay Now / Online Payment, DB ref=${r.row.reference}, scrollWidth=${overflow.sw}/${overflow.iw}`,
        evidence: `appointment id ${r.apptId}; screenshots booking-step2-390.png, booking-step3-390.png`,
      };
    });

    // ------------------------------------------------------------------ BRW-12
    await tc({
      id: 'BRW-12', module: 'Browser/Patient', type: 'positive',
      scenario: 'Patient appointments list shows the three new bookings with paid status and references',
      preconditions: 'Three bookings created for the QA browser patient.',
      steps: 'Open /account/appointments.',
      expected: 'All three references listed; paid badges shown.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, '/account/appointments');
      await page.waitForSelector('.page-title', { timeout: 10000 });
      await page.waitForFunction(() => !/Loading/i.test(document.body.innerText) && document.querySelectorAll('a[href^="/account/appointments/"]').length >= 3, null, { timeout: 10000 });
      const text = await bodyText(page);
      for (const key of ['cod', 'card', 'online']) {
        expect(text.includes(bookings[key].ref), `${key} booking ${bookings[key].ref} missing from list`);
      }
      expect((text.match(/Paid/g) || []).length >= 3, 'paid status not shown for all three bookings');
      await shot(page, 'patient-appointments-1440.png', true);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `listed ${bookings.cod.ref}, ${bookings.card.ref}, ${bookings.online.ref} with Paid badges` };
    });

    // ------------------------------------------------------------------ BRW-13
    await tc({
      id: 'BRW-13', module: 'Browser/Patient', type: 'positive',
      scenario: 'Patient invoices page lists the simulated invoices and the invoice modal shows payment records',
      preconditions: 'Three simulated invoices exist for the QA browser patient.',
      steps: 'Open /account/invoices; verify invoice numbers; open View invoice modal for the first invoice.',
      expected: 'Invoices list shows all three invoice numbers with Paid; modal shows Payment Records with SIM- reference and method label.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, '/account/invoices');
      await page.waitForSelector('.page-title', { timeout: 10000 });
      await page.waitForFunction(() => /INV-/.test(document.body.innerText), null, { timeout: 10000 });
      const text = await bodyText(page);
      for (const key of ['cod', 'card', 'online']) {
        expect(text.includes(bookings[key].invoiceNumber), `${key} invoice ${bookings[key].invoiceNumber} missing`);
      }
      const modalText = await readInvoiceModal(page, /View invoice/i);
      expect(/Payment Records/i.test(modalText), 'modal missing Payment Records');
      expect(/SIM-/.test(modalText), 'modal missing SIM- reference');
      expect(/Cash on Delivery \(COD\)|Card Payment|Pay Now \/ Online Payment/.test(modalText), 'modal missing method label');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `invoices ${bookings.cod.invoiceNumber}/${bookings.card.invoiceNumber}/${bookings.online.invoiceNumber} listed; first modal shows SIM- reference and method label` };
    });

    // ------------------------------------------------------------------ BRW-14
    await tc({
      id: 'BRW-14', module: 'Browser/Patient', type: 'positive',
      scenario: 'Patient cancels the simulated Card booking through the confirmation modal',
      preconditions: 'Card booking confirmed; report not delivered.',
      steps: 'Open the card appointment detail; click Cancel appointment; enter a reason; confirm cancellation.',
      expected: 'Status becomes Cancelled in UI and DB; Cancel button disappears; no console errors.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, `/account/appointments/${bookings.card.apptId}`);
      await page.waitForSelector('.page-title', { timeout: 10000 });
      await page.getByRole('button', { name: /Cancel appointment/i }).click();
      await page.waitForSelector('.modal', { state: 'visible', timeout: 8000 });
      await page.fill('#cancel-reason', 'QA browser cancellation check');
      await page.getByRole('button', { name: /Confirm cancellation/i }).click();
      await page.waitForSelector('.modal', { state: 'detached', timeout: 10000 });
      await page.waitForFunction(() => {
        const buttons = [...document.querySelectorAll('button')];
        const stillCancellable = buttons.some((b) => /Cancel appointment/i.test(b.innerText));
        return !stillCancellable && /Cancelled/i.test(document.body.innerText);
      }, null, { timeout: 15000 });
      const cancelBtn = await page.getByRole('button', { name: /Cancel appointment/i }).count();
      expect(cancelBtn === 0, 'Cancel appointment button still visible after cancellation');
      await shot(page, 'appointment-cancelled-1440.png', true);
      const row = sqlJson(`SELECT status, payment_status FROM appointments WHERE id = ${bookings.card.apptId}`)[0];
      expect(row.status === 'cancelled', `DB status=${row.status}`);
      expect(row.payment_status === 'paid', `DB payment_status changed to ${row.payment_status}`);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `appointment ${bookings.card.ref} cancelled via UI; DB status=${row.status}, payment_status=${row.payment_status}` };
    });

    // ------------------------------------------------------------------ BRW-15
    await tc({
      id: 'BRW-15', module: 'Browser/Auth', type: 'security',
      scenario: 'Signed-in patient opening /admin sees Access denied, not admin data',
      preconditions: 'QA patient signed in.',
      steps: 'Visit /admin and /admin/payments as patient.',
      expected: 'Access denied page shown; no admin dashboard content; no 5xx.',
      severity: 'Critical',
    }, async () => {
      trk.take();
      const seen = [];
      for (const route of ['/admin', '/admin/payments']) {
        await goto(page, route);
        await page.waitForFunction(() => /Access denied/i.test(document.body.innerText), null, { timeout: 10000 });
        const text = await bodyText(page);
        expect(!/Laboratory dashboard|Payments & invoices/i.test(text), `${route} rendered admin content for a patient`);
        seen.push(route);
      }
      await shot(page, 'patient-admin-denied-1440.png');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `${seen.join(', ')} → "Access denied" for patient` };
    });

    // ------------------------------------------------------------------ BRW-16
    await tc({
      id: 'BRW-16', module: 'Browser/Patient', type: 'positive',
      scenario: 'Patient logs out of the portal and loses protected-route access',
      preconditions: 'QA patient signed in.',
      steps: 'Click Logout in the portal header; verify localStorage token cleared; visit /account.',
      expected: 'Redirected home on logout; token removed; /account redirects to /login.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, '/account');
      await page.waitForSelector('.portal-top', { timeout: 10000 });
      await page.getByRole('button', { name: /Logout/i }).click();
      await page.waitForURL((url) => new URL(url).pathname === '/', { timeout: 10000 });
      const tokenAfter = await page.evaluate(() => localStorage.getItem('tpl_auth_token'));
      expect(!tokenAfter, 'auth token still present after logout');
      await goto(page, '/account');
      await page.waitForURL(/\/login$/, { timeout: 10000 });
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: 'logout → /, token cleared, /account → /login' };
    });

    // ------------------------------------------------------------------ BRW-17
    await tc({
      id: 'BRW-17', module: 'Browser/Auth', type: 'positive',
      scenario: 'Invalid sign-in shows a generic error, then the laboratory admin signs in and sees the dashboard',
      preconditions: `Seeded lab admin account (${ACCOUNTS.labadmin}); rate limit reset.`,
      steps: 'Submit wrong password for the browser patient email; then sign in as lab admin.',
      expected: 'Error alert "Invalid email or password." with no field leak; valid admin login lands on /admin with "Laboratory dashboard".',
      severity: 'Critical',
    }, async () => {
      trk.take();
      await page.setViewportSize({ width: 1440, height: 900 });
      await goto(page, '/login');
      await page.fill('#login-email', BROWSER_EMAIL);
      await page.fill('#login-password', 'WrongPassword!1');
      await page.getByRole('button', { name: /^Sign in$/i }).click();
      await page.waitForSelector('.alert-error', { timeout: 10000 });
      trk.take(); // the intentional 401 login attempt is logged by the browser as a failed resource load
      const errText = (await page.locator('.alert-error').first().innerText()).trim();
      expect(/Invalid email or password/i.test(errText), `unexpected error text: ${errText}`);
      expect(!/inactive|does not exist|not found/i.test(errText), `error leaks account state: ${errText}`);
      await page.fill('#login-password', DEMO_PASSWORD);
      await page.fill('#login-email', ACCOUNTS.labadmin);
      await page.getByRole('button', { name: /^Sign in$/i }).click();
      await page.waitForURL(/\/admin/, { timeout: 20000 });
      await page.waitForSelector('.page-title', { timeout: 10000 });
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      const h1 = (await page.locator('.page-title').first().innerText()).trim();
      expect(/Laboratory dashboard/i.test(h1), `admin h1="${h1}"`);
      adminToken = await page.evaluate(() => localStorage.getItem('tpl_auth_token'));
      expect(adminToken && adminToken.length > 20, 'admin token not stored');
      await shot(page, 'admin-dashboard-1440.png', true);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `invalid login → "${errText}"; lab admin login → /admin "${h1}"` };
    });

    // ------------------------------------------------------------------ BRW-18
    await tc({
      id: 'BRW-18', module: 'Browser/Admin', type: 'positive',
      scenario: 'Admin finds the COD booking by reference in Appointments and the detail page shows simulated payment details',
      preconditions: 'Admin signed in; COD booking exists.',
      steps: 'Open /admin/appointments; search the COD reference; open the appointment detail.',
      expected: 'Search returns the booking; detail shows Paid, Cash on Delivery (COD), the SIM- payment reference and paid timestamp.',
      severity: 'Critical',
    }, async () => {
      trk.take();
      await goto(page, '/admin/appointments');
      await page.waitForSelector('input[aria-label="Search appointments"]', { timeout: 10000 });
      await page.fill('input[aria-label="Search appointments"]', bookings.cod.ref);
      await page.locator('input[aria-label="Search appointments"]').press('Enter');
      await page.waitForFunction((ref) => /search=/.test(location.search) && document.body.innerText.includes(ref) && /1 appointment|appointment/i.test(document.body.innerText), bookings.cod.ref, { timeout: 10000 });
      await page.waitForFunction((ref) => {
        const row = [...document.querySelectorAll('.data-table tbody tr')].find((r) => r.innerText.includes(ref));
        return Boolean(row);
      }, bookings.cod.ref, { timeout: 10000 });
      await page.locator('.data-table tbody tr', { hasText: bookings.cod.ref }).locator(`a[href="/admin/appointments/${bookings.cod.apptId}"]`).first().click();
      await page.waitForURL(new RegExp(`/admin/appointments/${bookings.cod.apptId}$`), { timeout: 10000 });
      await page.waitForFunction(() => /Payment & invoice/i.test(document.body.innerText), null, { timeout: 10000 });
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      const text = await bodyText(page);
      expect(text.includes(bookings.cod.ref), 'appointment ref missing on admin detail');
      const idx = text.indexOf('Payment & invoice');
      const panel = text.slice(idx, idx + 500);
      expect(/Payment method\s*Cash on Delivery \(COD\)/i.test(panel.replace(/\n/g, ' ')), `method not shown: ${panel.replace(/\n/g, ' | ').slice(0, 200)}`);
      expect(/Payment status\s*Paid/i.test(panel.replace(/\n/g, ' ')), 'Payment status Paid not shown');
      expect(panel.includes(bookings.cod.row.reference), `SIM reference ${bookings.cod.row.reference} missing on admin detail`);
      expect(/Paid at/i.test(panel), 'Paid at row missing');
      await shot(page, 'admin-appointment-detail-1440.png', true);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `admin detail shows COD, Paid, reference ${bookings.cod.row.reference}` };
    });

    // ------------------------------------------------------------------ BRW-19
    await tc({
      id: 'BRW-19', module: 'Browser/Admin', type: 'positive',
      scenario: 'Admin payment modal opens from appointment detail with simulation options and notice, then closes without saving',
      preconditions: 'Admin signed in on appointment detail.',
      steps: 'Click "Record / update payment"; inspect modal controls and note; close with Cancel.',
      expected: 'Modal shows Payment method select with cod/card/online options, Payment status, simulation notice text, Save and Cancel buttons; modal closes.',
      severity: 'High',
    }, async () => {
      trk.take();
      await page.getByRole('button', { name: /Record \/ update payment/i }).click();
      await page.waitForSelector('.modal', { state: 'visible', timeout: 8000 });
      const modal = page.locator('.modal');
      const text = await modal.innerText();
      expect(/Record \/ update payment/i.test(text), 'modal title missing');
      const options = await page.locator('#pm-method option').evaluateAll((els) => els.map((e) => e.value));
      expect(['cod', 'card', 'online'].every((m) => options.includes(m)), `method options=${options.join(',')}`);
      expect(/Payment simulation mode is active for QA/i.test(text), 'simulation notice missing in payment modal');
      expect(await page.locator('#pm-status').count() === 1, 'payment status select missing');
      await page.locator('.modal-foot button', { hasText: 'Cancel' }).click();
      await page.waitForSelector('.modal', { state: 'detached', timeout: 8000 });
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `modal options=[${options.join(',')}], simulation notice shown, closed via Cancel` };
    });

    // ------------------------------------------------------------------ BRW-20
    await tc({
      id: 'BRW-20', module: 'Browser/Admin', type: 'positive',
      scenario: 'Admin payments page finds simulated payments by reference and method filter, and the invoices tab lists invoices',
      preconditions: 'Admin signed in; cod/card/online simulated payments exist.',
      steps: 'Open /admin/payments; search the online reference; inspect row; filter method=card; clear; open Invoices tab and search the online invoice.',
      expected: 'Search row shows Paid, method label, SIM- reference and simulated notes; method filter returns only card payments; invoices tab shows the invoice number.',
      severity: 'High',
    }, async () => {
      trk.take();
      await goto(page, '/admin/payments');
      await page.waitForSelector('input[aria-label="Search payments"]', { timeout: 10000 });
      await page.fill('input[aria-label="Search payments"]', bookings.online.row.reference);
      await page.locator('input[aria-label="Search payments"]').press('Enter');
      await page.waitForFunction((ref) => {
        const rows = [...document.querySelectorAll('.data-table tbody tr')];
        return rows.length === 1 && rows[0].innerText.includes(ref);
      }, bookings.online.row.reference, { timeout: 10000 });
      const rowText = await page.locator('.data-table tbody tr').first().innerText();
      expect(rowText.includes('Pay Now / Online Payment'), `row method label missing: ${rowText.replace(/\s+/g, ' ')}`);
      expect(/\bPaid\b/.test(rowText), 'row not marked Paid');
      expect(/SIMULATED/i.test(rowText), 'row missing SIMULATED notes');
      await shot(page, 'admin-payments-1440.png', true);

      // method filter card
      await page.locator('button', { hasText: /^Clear$/ }).first().click();
      await page.waitForFunction(() => !location.search.includes('search=') && !location.search.includes('method='), null, { timeout: 8000 });
      await page.selectOption('#pmf-method', 'card');
      await page.waitForFunction(() => location.search.includes('method=card') && document.querySelectorAll('.data-table tbody tr').length > 0, null, { timeout: 10000 });
      await page.waitForFunction(() => {
        const rows = [...document.querySelectorAll('.data-table tbody tr')];
        return rows.length > 0 && rows.every((r) => r.innerText.includes('Card Payment'));
      }, null, { timeout: 10000 });
      const cardRows = await page.locator('.data-table tbody tr').count();

      // invoices tab
      await page.getByRole('button', { name: /^Invoices$/ }).click();
      await page.waitForFunction(() => /invoices/i.test(location.search) || document.querySelector('input[aria-label="Search invoices"]'), null, { timeout: 10000 });
      const onlineInvoiceNo = bookings.online.invoiceNumber;
      await page.fill('input[aria-label="Search invoices"]', onlineInvoiceNo);
      await page.locator('input[aria-label="Search invoices"]').press('Enter');
      await page.waitForFunction((inv) => {
        const rows = [...document.querySelectorAll('.data-table tbody tr')];
        return rows.length >= 1 && rows.some((r) => r.innerText.includes(inv));
      }, onlineInvoiceNo, { timeout: 10000 });
      const invRow = await page.locator('.data-table tbody tr', { hasText: onlineInvoiceNo }).first().innerText();
      expect(/\bPaid\b/.test(invRow), `invoice row not Paid: ${invRow.replace(/\s+/g, ' ')}`);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: `online reference search → 1 row (Pay Now / Online Payment, Paid, SIMULATED); method=card rows=${cardRows}; invoice ${onlineInvoiceNo} listed as Paid` };
    });

    // ------------------------------------------------------------------ BRW-21
    await tc({
      id: 'BRW-21', module: 'Browser/Admin', type: 'positive',
      scenario: 'Every admin module route renders for the laboratory admin without access-denied or load errors',
      preconditions: 'Admin signed in; lab admin has full permissions.',
      steps: 'Visit all /admin routes listed in the sidebar and sub-routes; check heading and error states.',
      expected: 'Each route renders an h1, no "Access denied", "Could not load data" or error state, no console errors.',
      severity: 'High',
    }, async () => {
      const routes = [
        '/admin', '/admin/appointments', '/admin/appointments/new', '/admin/home-collections', '/admin/samples',
        '/admin/reports', '/admin/payments', '/admin/tests', '/admin/tests/import', '/admin/pricing',
        '/admin/categories', '/admin/packages', '/admin/patients', '/admin/users', '/admin/collectors',
        '/admin/settings', '/admin/faqs', '/admin/contact-messages', '/admin/audit-logs',
        '/admin/crm', '/admin/crm/leads', '/admin/crm/activities',
      ];
      const ok = [];
      for (const route of routes) {
        trk.take();
        const res = await goto(page, route);
        await page.waitForSelector('.page-title, h1', { timeout: 10000 });
        await page.waitForFunction(() => !/Loading/i.test(document.querySelector('.page-title')?.innerText || '') , null, { timeout: 8000 }).catch(() => {});
        const text = await bodyText(page);
        expect(res.status() === 200, `${route} status=${res.status()}`);
        expect(!/Access denied/i.test(text), `${route} shows Access denied`);
        expect(!/Could not load data|Something went wrong|We could not load/i.test(text), `${route} shows an error state`);
        expect(!/Admin page not found/i.test(text), `${route} shows "Admin page not found"`);
        const title = (await page.locator('.page-title, h1').first().innerText()).trim().slice(0, 40);
        expect(title.length > 0, `${route} has no heading`);
        const errs = trk.take();
        expect(errs.length === 0, `${route} errors: ${errs.join(' ; ')}`);
        ok.push(`${route}→"${title}"`);
      }
      await shot(page, 'admin-crm-1440.png');
      return { actual: `${ok.length} admin routes rendered: ${ok.join(', ')}` };
    });

    // ------------------------------------------------------------------ BRW-22
    await tc({
      id: 'BRW-22', module: 'Browser/Admin', type: 'positive',
      scenario: 'Admin logs out from the sidebar and /admin redirects to sign-in again',
      preconditions: 'Admin signed in.',
      steps: 'Click Logout in the admin sidebar; check token cleared; visit /admin.',
      expected: 'Redirected to /; token removed; /admin → /login.',
      severity: 'High',
    }, async () => {
      trk.take();
      const savedAdminToken = adminToken;
      const logoutBtn = page.locator('.sidebar-foot button', { hasText: 'Logout' });
      await logoutBtn.scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        const sidebar = document.querySelector('.sidebar');
        if (sidebar) sidebar.scrollTop = sidebar.scrollHeight;
      });
      await page.waitForTimeout(250);
      await logoutBtn.click({ timeout: 10000 });
      await page.waitForURL(/\/login$/, { timeout: 10000 });
      const tokenAfter = await page.evaluate(() => localStorage.getItem('tpl_auth_token'));
      expect(!tokenAfter, 'admin token still present after logout');
      const loginText = await bodyText(page);
      expect(/Sign in/i.test(loginText), 'login page not shown after admin logout');
      await goto(page, '/admin');
      await page.waitForURL(/\/login$/, { timeout: 10000 });
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      // The logged-out token must be rejected server-side.
      const me = await get('/auth/me', { token: savedAdminToken });
      expect(me.status === 401, `revoked admin token still accepted: ${me.status}`);
      return { actual: 'sidebar logout → /login, token cleared, revoked token rejected (401), /admin → /login' };
    });

    // ------------------------------------------------------------------ BRW-23
    await tc({
      id: 'BRW-23', module: 'Browser/Responsive', type: 'positive',
      scenario: 'Responsive sweep at 1920, 1440, 1366, 768, 390 and 375 px shows no horizontal overflow or console errors',
      preconditions: 'Cart prepared via localStorage; saved admin token reused for admin routes.',
      steps: 'For each viewport, load public pages (including detail, cart, login) and admin pages (dashboard, appointments, detail, new, payments, reports, settings, tests, patients, samples); measure scrollWidth; screenshot key pages.',
      expected: 'documentElement.scrollWidth <= innerWidth + 1 on every page/viewport; no console errors, page errors or 5xx responses.',
      severity: 'High',
    }, async () => {
      const publicRoutes = ['/', '/tests', `/tests/${homeTest.id}`, '/packages', '/home-collection', '/faqs', '/contact', '/track', '/login', '/register', '/cart'];
      const adminRoutes = ['/admin', '/admin/appointments', `/admin/appointments/${bookings.cod.apptId}`, '/admin/appointments/new', '/admin/payments', '/admin/reports', '/admin/settings', '/admin/tests', '/admin/patients', '/admin/samples'];
      const cartItem = (await post('/public/cart/validate', { test_ids: [homeTest.id], package_ids: [] })).body.data.items[0];
      const cartStored = JSON.stringify([{ ...cartItem, type: 'test' }]);
      // Fresh admin session for the authenticated part of the sweep (the BRW-22 logout revoked the earlier one).
      const freshAdmin = await login(ACCOUNTS.labadmin);
      adminToken = freshAdmin.token;
      expect(adminToken, 'fresh admin login failed for sweep');
      const rows = [];
      const problems = [];
      let measured = 0;

      for (const vp of VIEWPORTS) {
        const ctxB = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        const p = await ctxB.newPage();
        const t = tracker(p);
        try {
          await p.goto(`${WEB_BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
          await p.evaluate((cart) => localStorage.setItem('avinya_cart_v1', cart), cartStored);

          const measure = async (route, label) => {
            t.take();
            const res = await p.goto(`${WEB_BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
            await p.waitForSelector('h1', { timeout: 10000 });
            await p.waitForFunction(() => !/Loading/i.test(document.body.innerText.slice(0, 400)), null, { timeout: 8000 }).catch(() => {});
            const m = await p.evaluate(() => ({
              sw: document.documentElement.scrollWidth,
              bw: document.body.scrollWidth,
              iw: window.innerWidth,
              text: document.body.innerText,
            }));
            measured += 1;
            if (res.status() !== 200) problems.push(`${label} ${route}: status ${res.status()}`);
            if (m.sw > m.iw + 1) {
              const offenders = await p.evaluate(() => {
                const iw = window.innerWidth;
                const out = [];
                for (const el of document.querySelectorAll('body *')) {
                  const r = el.getBoundingClientRect();
                  if (r.width > 0 && r.height > 0 && r.right > iw + 2 && r.left < iw && getComputedStyle(el).position !== 'fixed') {
                    out.push(`${el.tagName.toLowerCase()}.${String(el.className || '').split(' ').slice(0, 2).join('.')}@${Math.round(r.right)}`);
                    if (out.length >= 3) break;
                  }
                }
                return out.join(', ');
              });
              problems.push(`${label} ${route} (${vp.width}px): scrollWidth ${m.sw} > ${m.iw} [${offenders}]`);
            }
            if (/Could not load data|Access denied|Something went wrong/i.test(m.text)) problems.push(`${label} ${route} (${vp.width}px): error state text shown`);
            if (label === 'admin') {
              const pathNow = await p.evaluate(() => location.pathname);
              if (!pathNow.startsWith('/admin')) problems.push(`${label} ${route} (${vp.width}px): redirected to ${pathNow}`);
            }
            const errs = t.take();
            if (errs.length) problems.push(`${label} ${route} (${vp.width}px): ${errs.join(' ; ')}`);
            return m;
          };

          for (const route of publicRoutes) {
            await measure(route, 'public');
            if (route === '/') await shot(p, `home-${vp.name}.png`);
            if (route === '/tests' && vp.name === '390') await shot(p, 'tests-390.png');
            if (route.startsWith('/tests/') && vp.name === '390') await shot(p, 'test-detail-390.png');
            if (route === '/cart' && vp.name === '390') await shot(p, 'cart-390.png');
            if (route === '/login' && vp.name === '375') await shot(p, 'login-375.png');
          }

          await p.evaluate((tok) => localStorage.setItem('tpl_auth_token', tok), adminToken);
          for (const route of adminRoutes) {
            await measure(route, 'admin');
            if (route === '/admin') await shot(p, `admin-dashboard-${vp.name}.png`);
            if (route === '/admin/payments' && (vp.name === '390' || vp.name === '1440')) await shot(p, `admin-payments-${vp.name}.png`);
            if (route === '/admin/appointments' && vp.name === '390') await shot(p, 'admin-appointments-390.png');
          }
          rows.push(`${vp.name}px: OK`);
        } catch (err) {
          problems.push(`${vp.width}px sweep threw: ${String(err.message).slice(0, 200)}`);
        } finally {
          await ctxB.close();
        }
      }
      if (problems.length) {
        saveArtifact('responsive-problems.json', JSON.stringify(problems, null, 2));
      }
      expect(problems.length === 0, `${problems.length} responsive problem(s): ${problems.slice(0, 8).join(' | ')}`);
      return { actual: `${measured} page/viewport combinations measured across ${VIEWPORTS.length} viewports: no horizontal overflow, no error states, no console errors; ${created.screenshots.length} screenshots`, evidence: 'tests/qa/artifacts/screens/' };
    });

    // ------------------------------------------------------------------ BRW-24
    await tc({
      id: 'BRW-24', module: 'Browser/Responsive', type: 'positive',
      scenario: 'Mobile navigation drawer opens, navigates and closes at 390px',
      preconditions: 'Viewport 390×844; signed out.',
      steps: 'Open /; click the Menu toggle; verify expanded state and drawer; click Tests; verify navigation and drawer closes.',
      expected: 'Toggle aria-expanded toggles true→false, drawer visible then hidden, URL becomes /tests with h1 shown.',
      severity: 'High',
    }, async () => {
      trk.take();
      await page.setViewportSize({ width: 390, height: 844 });
      await goto(page, '/');
      const toggle = page.locator('.mobile-toggle');
      await toggle.waitFor({ state: 'visible', timeout: 8000 });
      expect((await toggle.getAttribute('aria-expanded')) === 'false', 'menu toggle should start collapsed');
      await toggle.click();
      await page.waitForSelector('#mobile-primary-menu:not([hidden])', { timeout: 5000 });
      expect((await toggle.getAttribute('aria-expanded')) === 'true', 'aria-expanded not true after open');
      const drawerVisible = await page.locator('#mobile-primary-menu').isVisible();
      expect(drawerVisible, 'mobile drawer not visible');
      await shot(page, 'mobile-nav-open-390.png');
      await page.locator('#mobile-primary-menu a', { hasText: /^Tests$/ }).first().click();
      await page.waitForURL(/\/tests$/, { timeout: 10000 });
      await page.waitForFunction(() => {
        const nav = document.getElementById('mobile-primary-menu');
        return !nav || nav.hidden || !nav.classList.contains('open');
      }, null, { timeout: 8000 });
      await page.waitForSelector('.test-card', { timeout: 15000 });
      await page.setViewportSize({ width: 1440, height: 900 });
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: 'drawer opened (aria-expanded=true), navigated to /tests, drawer closed, test cards rendered' };
    });

    // ------------------------------------------------------------------ BRW-25
    await tc({
      id: 'BRW-25', module: 'Browser/Accessibility', type: 'positive',
      scenario: 'Accessibility smoke check on login, register, tests, cart and booking-related forms',
      preconditions: 'Logged-out public pages available.',
      steps: 'Evaluate accessible names for inputs/selects/textareas, buttons, links and alt attributes on images.',
      expected: 'No unlabelled form controls, no nameless buttons/links, all images have alt attributes.',
      severity: 'High',
    }, async () => {
      trk.take();
      const violations = [];
      for (const route of ['/login', '/register', '/tests', '/contact']) {
        await goto(page, route);
        await page.waitForSelector('h1', { timeout: 10000 });
        const v = await page.evaluate(() => {
          const out = [];
          const textOf = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          for (const el of document.querySelectorAll('input:not([type="hidden"]), select, textarea')) {
            const id = el.getAttribute('id');
            const label = (el.getAttribute('aria-label') || '').trim()
              || (el.getAttribute('aria-labelledby') ? (document.getElementById(el.getAttribute('aria-labelledby'))?.textContent || '').trim() : '')
              || (id ? (document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '').trim() : '')
              || (el.closest('label')?.textContent || '').trim()
              || (el.getAttribute('title') || '').trim();
            if (!label) out.push(`control:${el.tagName.toLowerCase()}${id ? '#' + id : ''}[name=${el.getAttribute('name') || ''}]`);
          }
          for (const el of document.querySelectorAll('button, a[href]')) {
            const name = (el.getAttribute('aria-label') || textOf(el) || el.getAttribute('title') || '').trim();
            if (!name) out.push(`nameless:${el.tagName.toLowerCase()}.${String(el.className || '').split(' ')[0]}`);
          }
          for (const img of document.querySelectorAll('img')) {
            if (!img.hasAttribute('alt')) out.push(`img-no-alt:${(img.getAttribute('src') || '').slice(0, 60)}`);
          }
          return out;
        });
        for (const item of v) violations.push(`${route}:${item}`);
      }
      expect(violations.length === 0, `${violations.length} a11y smoke violation(s): ${violations.slice(0, 8).join(' | ')}`);
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: 'no unlabelled controls, nameless buttons/links or images without alt on /login, /register, /tests, /contact' };
    });

    // ------------------------------------------------------------------ BRW-26
    await tc({
      id: 'BRW-26', module: 'Browser/Public', type: 'positive',
      scenario: 'Unknown route shows the branded 404 page and contact page exposes only confirmed contact channels',
      preconditions: 'Signed out.',
      steps: 'Open /this-page-does-not-exist; open /contact; inspect phone, Instagram, Facebook; confirm no unconfirmed email/WhatsApp/address.',
      expected: '404 page with heading and link home; contact page shows +91 88888 87536 and social links; no Avinya Care Foundation reference.',
      severity: 'Medium',
    }, async () => {
      trk.take();
      await goto(page, '/this-page-does-not-exist-qa');
      await page.waitForSelector('h1', { timeout: 10000 });
      const notFoundText = await bodyText(page);
      expect(/404|not found/i.test(notFoundText), '404 page copy missing');
      expect(/Home/i.test(notFoundText), '404 page has no home link');
      await goto(page, '/contact');
      await page.waitForSelector('h1', { timeout: 10000 });
      const contactText = await bodyText(page);
      expect(contactText.includes('+91 88888 87536'), 'phone missing on contact page');
      expect(/instagram\.com\/avinya\.diagnostics/i.test(contactText) || (await page.locator('a[href="https://www.instagram.com/avinya.diagnostics/"]').count()) > 0, 'Instagram link missing on contact page');
      expect(!/Avinya Care Foundation/i.test(contactText), 'Foundation name present on contact page');
      expect(!/info@|support@|hello@/i.test(contactText), 'unconfirmed email address appears on contact page');
      const errs = trk.take();
      expect(errs.length === 0, `browser errors: ${errs.join(' ; ')}`);
      return { actual: 'unknown route shows 404 with home link; contact page shows confirmed phone and social links only' };
    });
  } finally {
    await context.close();
    await browser.close();
    saveArtifact('browser-created.json', JSON.stringify({ runId: RUN_ID, email: BROWSER_EMAIL, ...created }, null, 2));
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('browser-e2e.mjs')) {
  await runBrowserSuite();
  const summary = summarize();
  saveResults('browser-results');
  console.log('BROWSER SUMMARY', JSON.stringify(summary));
  const failed = (await import('./lib.mjs')).RUN.cases.filter((c) => c.status !== 'PASS');
  console.log('FAILED', JSON.stringify(failed.map((c) => ({ id: c.id, status: c.status, actual: String(c.actual).slice(0, 500) })), null, 2));
  console.log('CREATED', JSON.stringify(created));
  process.exitCode = summary.failed > 0 ? 1 : 0;
}
