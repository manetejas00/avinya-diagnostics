#!/usr/bin/env node
/**
 * Generates robots.txt, sitemap.xml and llms.txt into public/ using a single
 * canonical site URL so search engines, answer engines and AI agents get
 * consistent absolute URLs.
 *
 * Usage:
 *   npm run seo
 *   SITE_URL=https://your-domain.example npm run build
 *
 * Default site URL is the current public preview URL (see README "Public links").
 * It can be overridden with SITE_URL (or VITE_SITE_URL) at build time.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const publicDir = resolve(root, 'public');

const DEFAULT_SITE_URL = 'https://ethernet-guests-geographic-montreal.trycloudflare.com';
const SITE_URL = String(process.env.SITE_URL || process.env.VITE_SITE_URL || DEFAULT_SITE_URL)
  .trim()
  .replace(/\/+$/, '');

const trackingComingSoon = !['false', '0', 'off', 'no'].includes(
  String(process.env.VITE_TRACKING_COMING_SOON ?? 'true').trim().toLowerCase()
);

const pages = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.5' },
  { path: '/services', changefreq: 'monthly', priority: '0.7' },
  { path: '/tests', changefreq: 'weekly', priority: '0.9' },
  { path: '/packages', changefreq: 'weekly', priority: '0.7' },
  { path: '/home-collection', changefreq: 'monthly', priority: '0.8' },
  { path: '/faqs', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.6' },
];
if (!trackingComingSoon) {
  pages.push({ path: '/track', changefreq: 'monthly', priority: '0.5' });
}

const robots = `# Avinya Diagnostics — robots.txt
# Public pages may be crawled by search engines and AI answer-engine crawlers.
# Private areas (admin, patient account, checkout, auth, API) are disallowed.

User-agent: *
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Applebot
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /cart
Disallow: /book
Disallow: /login
Disallow: /register
Disallow: /api/

# Training-only crawlers (GPTBot, ClaudeBot, CCBot, Google-Extended, Applebot-Extended)
# follow the User-agent: * policy above.

Sitemap: ${SITE_URL}/sitemap.xml
`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (page) =>
      `  <url>\n    <loc>${SITE_URL}${page.path}</loc>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`
  )
  .join('\n')}
</urlset>
`;

const trackingLine = trackingComingSoon
  ? '- Appointment progress tracking (public tracking page and patient appointment progress view) is currently showing a Coming Soon notice while the tracking experience is being upgraded.'
  : '- Appointment tracking is available on the Track page using your appointment reference and registered mobile number.';

const llms = `# Avinya Diagnostics

> Precision in Every Diagnosis. Book pathology lab tests, choose home sample collection where available, and access reports from a secure patient account.

## What this site is

Avinya Diagnostics is a diagnostic laboratory website for booking lab tests and health checkup packages, scheduling sample collection (home sample collection where available), and viewing reports in a patient account. Content on the site is for appointment and general information only and is not a medical diagnosis or medical advice.

## Main pages

- [Home](${SITE_URL}/): Book lab tests and health checkup packages; browse popular tests.
- [Individual lab tests](${SITE_URL}/tests): Searchable catalogue of lab tests with sample type, preparation instructions, test details and pricing.
- [Test packages](${SITE_URL}/packages): Health checkup packages that combine multiple tests.
- [Home sample collection](${SITE_URL}/home-collection): How home sample collection works and tests available for collection at home.
- [Our services](${SITE_URL}/services): Overview of booking, home collection, reports and laboratory workflows.
- [FAQs](${SITE_URL}/faqs): Answers about booking, home collection, reports, payments and accounts.
- [About](${SITE_URL}/about): About Avinya Diagnostics.
- [Contact](${SITE_URL}/contact): Contact form and confirmed contact channels.
${trackingComingSoon ? '- [Appointment tracking](' + SITE_URL + '/track): Currently showing a "Tracking System Coming Soon" notice.' : '- [Appointment tracking](' + SITE_URL + '/track): Track an appointment with your reference number and registered mobile number.'}

## Key facts (confirmed)

- Brand: Avinya Diagnostics
- Slogan: Precision in Every Diagnosis.
- Phone: +91 88888 87536
- Instagram: https://www.instagram.com/avinya.diagnostics/
- Facebook: https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr
- Appointment reference format: TPL-YYYY-000001
- Reports are published to the patient account as PDF files after processing and verification.
${trackingLine}
- Payment options are shown during checkout and on the patient invoice.

## Optional

- [Sitemap](${SITE_URL}/sitemap.xml)
`;

mkdirSync(publicDir, { recursive: true });
writeFileSync(resolve(publicDir, 'robots.txt'), robots, 'utf8');
writeFileSync(resolve(publicDir, 'sitemap.xml'), sitemap, 'utf8');
writeFileSync(resolve(publicDir, 'llms.txt'), llms, 'utf8');

console.log(`SEO files generated for ${SITE_URL} (robots.txt, sitemap.xml, llms.txt)`);
