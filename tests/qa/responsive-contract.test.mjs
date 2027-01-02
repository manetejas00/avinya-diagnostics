/**
 * Static contract checks for the Next.js public redesign.
 * Replaces the Vite-era CSS/route assertions that read deleted src/ files.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');

const site = read('content/site.ts');
const header = read('components/site/SiteHeader.tsx');
const bar = read('components/site/MobileActionBar.tsx');
const button = read('components/site/EnquiryButton.tsx');
const css = read('app/globals.css');
const htaccess = read('deploy/hostinger-public-htaccess');

const EXPECTED_NAV = [
  ['Home', '/'],
  ['Diagnostic Tests', '/tests'],
  ['Cancer Screening', '/cancer-screening'],
  ['Health Packages', '/health-packages'],
  ['Eye Care', '/eye-care'],
  ['Insurance & Assistance', '/insurance'],
  ['About Us', '/about'],
];

test('primary and mobile navigation match the master brief §10 labels', () => {
  const navBlock = site.split('export const NAV_LINKS = [')[1]?.split('] as const;')[0] ?? '';
  const mobileBlock = site.split('export const MOBILE_NAV_LINKS = [')[1]?.split('] as const;')[0] ?? '';
  for (const [label, href] of EXPECTED_NAV) {
    assert.match(navBlock, new RegExp(`\\{ label: '${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}', href: '${href}' \\}`), `desktop nav missing ${label}`);
    assert.match(mobileBlock, new RegExp(`\\{ label: '${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}', href: '${href}' \\}`), `mobile nav missing ${label}`);
  }
  assert.match(header, /NAV_LINKS\.map/);
  assert.match(header, /MOBILE_NAV_LINKS\.map/);
  assert.match(header, /aria-label="Open navigation menu"/);
  assert.match(header, /aria-expanded=\{open\}/);
});

test('mobile app bottom navigation has the required five destinations and honest enquiry CTA', () => {
  assert.match(bar, /min-h-\[52px\]/);
  for (const label of ['Home', 'Tests', 'Packages', 'Enquire', 'More']) {
    assert.match(bar, new RegExp(`label: '${label}'`), `bottom nav missing ${label}`);
  }
  assert.match(bar, /avinya-diag:open-nav/);
  assert.match(bar, /channel === 'whatsapp' \? 'Enquire on WhatsApp \(opens in a new tab\)' : 'Call to enquire'/);
  assert.match(button, /channel === 'whatsapp' \? 'Enquire on WhatsApp' : 'Call to enquire'/);
  assert.match(button, /data-enquiry-channel=\{channel\}/);
});

test('mobile navigation drawer is portaled outside the blurred sticky header', () => {
  const header = read('components/site/SiteHeader.tsx');
  assert.match(header, /avinya-diag:open-nav/);
  // The drawer must be a sibling after </header>, not a fixed descendant of a
  // backdrop-filter ancestor (which collapses fixed inset-0 to the header box).
  assert.match(header, /<\/header>\s*\{\s*open \?/s);
});

test('PWA manifest and service worker are published and registered', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((i) => i.sizes === '192x192'));
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose?.includes('maskable')));
  assert.match(read('public/sw.js'), /CACHE_VERSION/);
  assert.match(read('components/common/PWARegister.tsx'), /serviceWorker\.register\('\/sw\.js'\)/);
});

test('public stylesheet keeps visible focus indicators, reduced-motion support and no horizontal overflow', () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /overflow-x:\s*clip/);
});

test('removed public URLs redirect permanently and admin auth is untouched', () => {
  assert.match(htaccess, /RewriteRule \^\(\?:login\|register\|book\|cart\|track\|account\).*R=301/);
  const adminLayout = read('app/admin/layout.jsx');
  assert.match(adminLayout, /RequireAuth roles=\{STAFF_ROLES\}/);
});

test('Hostinger static-export rewrite rules keep public /tests and /services routes reachable', () => {
  // Regression: a source-folder deny rule previously blocked /tests/<slug> with 403,
  // breaking Next.js 16 router HEAD prefetches (1440rgql-*.js).
  const denyDirs = htaccess.match(/RewriteRule \^\(\?:[^)]+\)\(\?:\/\|\$\) - \[F,L,NC\]/)?.[0] ?? '';
  assert.ok(denyDirs, 'source-folder deny rule missing');
  assert.doesNotMatch(denyDirs, /\|tests\|/);
  assert.doesNotMatch(denyDirs, /\|services\|/);
  assert.match(htaccess, /DirectorySlash Off/);
  assert.match(htaccess, /RewriteCond %\{REQUEST_FILENAME\} !-f\s*\r?\nRewriteCond %\{DOCUMENT_ROOT\}\/\$1\.html -f\s*\r?\nRewriteRule \^\(\.\+\?\)\/\?\$ \$1\.html \[END\]/);
  // Guarded 404 fallback: existing static files and ErrorDocument subrequests must not 404.
  assert.match(htaccess, /RewriteCond %\{ENV:REDIRECT_STATUS\} \^\$\s*\r?\nRewriteCond %\{REQUEST_FILENAME\} !-f\s*\r?\nRewriteCond %\{REQUEST_FILENAME\} !-d\s*\r?\nRewriteRule \^ - \[R=404,L\]/);
});
