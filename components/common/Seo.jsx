'use client';

import { useEffect } from 'react';
import { BRAND_NAME, DEFAULT_DESCRIPTION, OG_IMAGE_PATH, absoluteUrl, organizationNode, websiteNode } from '@/lib/seo';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content === null || content === undefined || content === '') {
    if (el && el.dataset.seo === '1') el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    el.dataset.seo = '1';
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

/**
 * Lightweight per-route SEO/AEO head manager (no extra dependencies).
 * Updates title, description, robots, canonical, Open Graph, Twitter card and
 * a page-level JSON-LD block. Private/utility pages pass noindex.
 */
export default function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  type = 'website',
  image = OG_IMAGE_PATH,
  noindex = false,
  jsonLd = null,
}) {
  const jsonLdKey = jsonLd && jsonLd.length > 0 ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const fullTitle = title
      ? (String(title).includes(BRAND_NAME) ? String(title) : `${title} | ${BRAND_NAME}`)
      : BRAND_NAME;
    const desc = description || DEFAULT_DESCRIPTION;
    const canonicalPath = path || (typeof window !== 'undefined' ? window.location.pathname : '/');
    const canonical = absoluteUrl(canonicalPath);
    const imageUrl = absoluteUrl(image || OG_IMAGE_PATH);

    document.title = fullTitle;

    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:site_name', BRAND_NAME);
    setMeta('property', 'og:image', imageUrl);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', imageUrl);

    let link = document.head.querySelector('link[rel="canonical"][data-seo="1"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      link.dataset.seo = '1';
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonical);

    let script = document.getElementById('page-jsonld');
    if (jsonLdKey) {
      if (!script) {
        script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'page-jsonld';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [organizationNode(), websiteNode(), ...JSON.parse(jsonLdKey)],
      });
    } else if (script) {
      script.remove();
    }
  }, [title, description, path, type, image, noindex, jsonLdKey]);

  return null;
}
