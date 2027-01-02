import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const read = (rel) => readFile(new URL(`../../${rel}`, import.meta.url), 'utf8');
const exists = async (rel) => {
  try {
    await access(new URL(`../../${rel}`, import.meta.url));
    return true;
  } catch {
    return false;
  }
};

test('public enquiries are WhatsApp/call — no login, registration or booking UI', async () => {
  const header = await read('components/site/SiteHeader.tsx');
  assert.doesNotMatch(header, /\/login|\/register|\/book|Book Appointment|My Account/);
  assert.match(header, /EnquiryButton/);
  const home = await read('app/(site)/page.tsx');
  assert.doesNotMatch(home, /\/login|\/register|Create a patient account/);
  for (const removed of ['app/(site)/login', 'app/(site)/register', 'app/(site)/book', 'app/(site)/cart', 'app/(site)/track', 'app/(site)/account']) {
    assert.equal(await exists(removed), false, `${removed} should no longer exist`);
  }
  const contact = await read('app/(site)/contact/page.tsx');
  assert.doesNotMatch(contact, /<form/);
  assert.match(contact, /EnquiryButton/);
});

test('WhatsApp enquiries use the standard editable template without prices', async () => {
  const lib = await read('lib/whatsapp.ts');
  assert.match(lib, /WHATSAPP_NUMBER/);
  assert.match(lib, /NEXT_PUBLIC_WHATSAPP_NUMBER/);
  assert.match(lib, /Hello, I would like to enquire about the following:/);
  assert.doesNotMatch(lib, /Automatically Filled|Service Category:/);
  assert.match(lib, /Includes:/);
  assert.match(lib, /Page:/);
  assert.match(lib, /Patient details \(optional — edit before sending\)/);
  assert.match(lib, /Home collection needed:/);
  assert.match(lib, /Please share availability and further details\./);
  assert.doesNotMatch(lib, /Listed Price:|₹\$\{|context\.price|price\s*\}/);
  assert.match(lib, /return \{ href: SITE\.phoneTel, channel: 'phone', message \};/);

  const button = await read('components/site/EnquiryButton.tsx');
  assert.match(button, /enquiryLink\(context, pageUrl\)/);
  assert.match(button, /window\.location\.href/);

  const catalogue = await read('components/catalogue/CatalogueBrowser.tsx');
  assert.match(catalogue, /labels\.selectForEnquiry/);
  assert.match(catalogue, /kind: 'tests'/);
  assert.match(catalogue, /labels\.enquire/);
  assert.match(catalogue, /bottom-\[calc\(5\.5rem_.*safe-area-inset-bottom/);

  const packageDetail = await read('app/(site)/health-packages/[slug]/page.tsx');
  assert.match(packageDetail, /includedTests: pkg\.tests/);
});

test('mobile glass navigation and Helping Hands preserve legibility', async () => {
  const nav = await read('components/site/MobileActionBar.tsx');
  const css = await read('app/globals.css');
  const hands = await read('components/site/HelpingHands.tsx');
  const home = await read('app/(site)/page.tsx');
  assert.match(nav, /mobile-glass-nav/);
  assert.match(nav, /backdrop-blur-\[20px\] backdrop-saturate-150/);
  assert.match(nav, /safe-area-inset-bottom/);
  assert.match(css, /prefers-reduced-transparency: reduce/);
  assert.match(css, /prefers-contrast: more/);
  assert.match(home, /<HelpingHands \/>/);
  assert.match(hands, /yk-trust-logo\.png/);
  assert.match(hands, /width=\{1205\}/);
});

test('medical disclaimer is published verbatim on cancer screening content', async () => {
  const site = await read('content/site.ts');
  assert.match(
    site,
    /Tumour marker tests alone cannot diagnose or rule out cancer\. Appropriate screening and diagnostic tests should be recommended and interpreted by qualified healthcare professionals\./,
  );
  const page = await read('app/(site)/cancer-screening/page.tsx');
  assert.match(page, /CANCER_SCREENING\.disclaimer/);
  assert.match(page, /CANCER_MARKER_INITIATIVE/);
  assert.doesNotMatch(site, /₹300/);
  assert.match(site, /enabled: false/);
});

test('coming-soon MRI/CT, no fake statistics and no nationwide claims', async () => {
  const site = await read('content/site.ts');
  assert.match(site, /MRI Scan/);
  assert.match(site, /CT Scan/);
  assert.match(site, /Coming Soon/);
  assert.match(site, /not currently available/);
  assert.doesNotMatch(site, /across India|nationwide|all over India/i);
  assert.doesNotMatch(site, /\b\d+\+?\s*(patients|doctors|labs|laboratories|reviews|rating|accuracy)\b/i);
  // No counter/animation components
  assert.equal(await exists('components/common/Counter.jsx'), false);
});

test('insurance and consultation pages carry disclaimers and do not promise outcomes', async () => {
  const site = await read('content/site.ts');
  assert.match(site, /does not guarantee insurance approval, coverage, claim settlement or scheme eligibility/);
  assert.match(site, /Avinya Diagnostics is not an insurance provider or intermediary/);
  assert.match(site, /Free doctor consultations are not advertised unless a qualified healthcare professional is available/);
  assert.match(site, /Ayushman Bharat PM-JAY/);
  assert.match(site, /Mahatma Jyotirao Phule Jan Arogya Yojana/);
  assert.match(site, /Contact us to confirm service availability in your area/);
});

test('foundation leadership is labelled as Foundation leadership, not Diagnostics staff', async () => {
  const site = await read('content/site.ts');
  const home = await read('app/(site)/page.tsx');
  const ngo = await read('app/(site)/ngo-support/page.tsx');
  assert.match(home + ngo, /not Avinya Diagnostics doctors or laboratory professionals/);
  assert.match(site, /Chandresh Pandey/);
  assert.match(site, /avinyacarefoundation\.org/);
});

test('admin console is preserved behind staff auth with RBAC wrappers', async () => {
  const layout = await read('app/admin/layout.jsx');
  assert.match(layout, /RequireAuth roles=\{STAFF_ROLES\}/);
  assert.match(layout, /isLogin/);
  const routes = [
    ['app/admin/appointments/page.jsx', 'appointments.view'],
    ['app/admin/appointments/view/page.jsx', 'appointments.view'],
    ['app/admin/appointments/new/page.jsx', 'appointments.create'],
    ['app/admin/tests/page.jsx', 'tests.view'],
    ['app/admin/pricing/page.jsx', 'pricing.view'],
    ['app/admin/users/page.jsx', 'users.view'],
    ['app/admin/seeders/page.jsx', "roles={['super_admin']}"],
    ['app/admin/audit-logs/page.jsx', 'audit.view'],
  ];
  for (const [file, needle] of routes) {
    const src = await read(file);
    assert.ok(src.includes(needle), `${file} should wrap view with ${needle}`);
  }
  const login = await read('app/admin/login/page.jsx');
  assert.match(login, /Staff sign in/);
  assert.doesNotMatch(login, /Create a patient account/);
  // Public app must not expose admin bootstrap
  assert.equal(await exists('app/(site)/setup'), false);
});

test('static export contains the expected public + admin pages', async () => {
  if (!(await exists('out/index.html'))) {
    assert.ok(true, 'static export not built yet — run npm run build first (skipped)');
    return;
  }
  for (const page of ['index.html', 'tests.html', 'health-packages.html', 'cancer-screening.html', 'eye-care.html', 'insurance.html', 'consultation.html', 'service-areas.html', 'mri-scan.html', 'ct-scan.html', 'about.html', 'faqs.html', 'contact.html', 'ngo-support.html', 'services.html', 'robots.txt', 'sitemap.xml', 'admin/login.html']) {
    assert.equal(await exists(`out/${page}`), true, `out/${page} should exist`);
  }
  const home = await read('out/index.html');
  assert.doesNotMatch(home, /Create a patient account|Book Appointment/);
  assert.match(home, /Avinya Diagnostics/);
  const cancer = await read('out/cancer-screening.html');
  assert.match(cancer, /Tumour marker tests alone cannot diagnose or rule out cancer/);
  for (const [slug, name] of [['mri-scan', 'MRI Scan'], ['ct-scan', 'CT Scan']]) {
    const page = await read(`out/${slug}.html`);
    assert.match(page, /Coming Soon/);
    assert.match(page, new RegExp(name));
    assert.match(page, /No launch date, price or booking availability is published yet/);
  }
});

test('navigation labels follow brief §10 and primary CTA stays channel-honest', async () => {
  const site = await read('content/site.ts');
  const header = await read('components/site/SiteHeader.tsx');
  const button = await read('components/site/EnquiryButton.tsx');
  for (const label of ['Home', 'Diagnostic Tests', 'Cancer Screening', 'Health Packages', 'Eye Care', 'Insurance & Assistance', 'About Us']) {
    assert.ok(site.includes(`label: '${label}'`), `missing navigation label ${label}`);
  }
  assert.match(header, /NAV_LINKS\.map/);
  assert.match(header, /MOBILE_NAV_LINKS\.map/);
  assert.match(button, /channel === 'whatsapp' \? 'Enquire on WhatsApp' : 'Call to enquire'/);
  const brand = await read('lib/brand.js');
  assert.doesNotMatch(brand, /avinyacarefoundation\.org\/events|foundation\.camps/);
});
