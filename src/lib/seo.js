/**
 * Shared SEO / AEO / GEO helpers for Avinya Diagnostics.
 * Only confirmed brand facts are used here (see docs/AVINYA_DIAGNOSTICS_MASTER_PROJECT.md
 * and the avinya-brand-governance skill): name, slogan, phone and social profiles.
 * No address, email, ratings, credentials or statistics are invented.
 */

export const DEFAULT_SITE_URL = 'https://ethernet-guests-geographic-montreal.trycloudflare.com';
export const BRAND_NAME = 'Avinya Diagnostics';
export const BRAND_SLOGAN = 'Precision in Every Diagnosis.';
export const BRAND_PHONE = '+91 88888 87536';
export const BRAND_LOGO_PATH = '/brand/avinya-logo-512.png';
export const OG_IMAGE_PATH = '/og-image.jpg';
export const BRAND_INSTAGRAM = 'https://www.instagram.com/avinya.diagnostics/';
export const BRAND_FACEBOOK = 'https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr';

export const DEFAULT_DESCRIPTION =
  'Book pathology lab tests and health checkup packages with Avinya Diagnostics. Browse tests, choose home sample collection where available, and access reports from your patient account.';

function normalizeSiteUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

/** Configured production URL when VITE_SITE_URL is set, otherwise the current origin. */
export function getSiteUrl() {
  const configured = normalizeSiteUrl(import.meta.env.VITE_SITE_URL);
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    return window.location.origin;
  }
  return DEFAULT_SITE_URL;
}

export function absoluteUrl(path = '/') {
  if (/^https?:\/\//i.test(String(path))) return String(path);
  const clean = String(path || '/').startsWith('/') ? String(path || '/') : `/${path}`;
  return `${getSiteUrl()}${clean}`;
}

export function organizationNode() {
  const site = getSiteUrl();
  return {
    '@type': ['Organization', 'MedicalOrganization'],
    '@id': `${site}/#organization`,
    name: BRAND_NAME,
    slogan: BRAND_SLOGAN,
    url: `${site}/`,
    logo: `${site}${BRAND_LOGO_PATH}`,
    telephone: BRAND_PHONE,
    sameAs: [BRAND_INSTAGRAM, BRAND_FACEBOOK],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: BRAND_PHONE,
      contactType: 'customer service',
      availableLanguage: 'en',
    },
  };
}

export function websiteNode() {
  const site = getSiteUrl();
  return {
    '@type': 'WebSite',
    '@id': `${site}/#website`,
    name: BRAND_NAME,
    url: `${site}/`,
    description: DEFAULT_DESCRIPTION,
    inLanguage: 'en',
    publisher: { '@id': `${site}/#organization` },
  };
}

export function webPageNode({ path = '/', name, description, type = 'WebPage' }) {
  const url = absoluteUrl(path);
  const site = getSiteUrl();
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: 'en',
    isPartOf: { '@id': `${site}/#website` },
    about: { '@id': `${site}/#organization` },
  };
}

export function breadcrumbNode(items) {
  const lastPath = items[items.length - 1]?.path || '/';
  return {
    '@type': 'BreadcrumbList',
    '@id': `${absoluteUrl(lastPath)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqPageNode(faqs = []) {
  const url = absoluteUrl('/faqs');
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    url,
    name: `${BRAND_NAME} — Frequently Asked Questions`,
    inLanguage: 'en',
    isPartOf: { '@id': `${getSiteUrl()}/#website` },
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function itemListNode({ path, name, items = [] }) {
  return {
    '@type': 'ItemList',
    '@id': `${absoluteUrl(path)}#itemlist`,
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path || `/tests/${item.id}`),
    })),
  };
}

export function medicalTestNode(test) {
  const url = absoluteUrl(`/tests/${test.id}`);
  const description = test.what_it_does || test.description || '';
  const node = {
    '@type': 'MedicalTest',
    '@id': `${url}#test`,
    name: test.name,
    url,
    provider: { '@id': `${getSiteUrl()}/#organization` },
  };
  if (description) node.description = description;
  return node;
}

export function productNode(pkg) {
  const url = absoluteUrl(`/packages/${pkg.id}`);
  const node = {
    '@type': 'Product',
    '@id': `${url}#package`,
    name: pkg.name,
    url,
    brand: { '@type': 'Brand', name: BRAND_NAME },
    offers: {
      '@type': 'Offer',
      price: Number(pkg.price || 0).toFixed(2),
      priceCurrency: 'INR',
      url,
    },
  };
  if (pkg.description) node.description = pkg.description;
  return node;
}

export function truncate(text, max = 155) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}
