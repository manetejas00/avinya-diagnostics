import { SITE } from '@/content/site';

export function canonical(path: string): string {
  const clean = path === '/' ? '/' : `/${path.replace(/^\/+|\/+$/g, '')}`;
  return `${SITE.siteUrl}${clean === '/' ? '/' : clean}`;
}

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}

export function pageMeta({ title, description, path, noindex }: PageMetaInput) {
  const url = canonical(path);
  const image = `${SITE.siteUrl}/og-image.jpg`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: 'website' as const,
      url,
      siteName: SITE.name,
      title,
      description,
      images: [{ url: image, alt: `${SITE.name} — ${SITE.slogan}` }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      url,
      title,
      description,
      images: [image],
    },
  };
}

export const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'MedicalBusiness',
  name: SITE.name,
  slogan: SITE.slogan,
  url: `${SITE.siteUrl}/`,
  logo: `${SITE.siteUrl}${SITE.logo}`,
  image: `${SITE.siteUrl}/og-image.jpg`,
  description:
    'Avinya Diagnostics is an accessible diagnostic healthcare platform serving Maharashtra and Goa, focused on cancer-related diagnostics and preventive healthcare.',
  telephone: '+91-7447441116',
  areaServed: [
    { '@type': 'State', name: 'Maharashtra' },
    { '@type': 'State', name: 'Goa' },
  ],
  sameAs: [SITE.instagram, SITE.facebook],
};

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonical(item.path),
    })),
  };
}

export function medicalTestJsonLd(test: {
  name: string;
  code?: string | null;
  description?: string | null;
  price?: number | null;
  category?: string | null;
  path: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalTest',
    name: test.name,
    ...(test.code ? { code: { '@type': 'MedicalCode', code: test.code } } : {}),
    ...(test.description ? { description: test.description } : {}),
    ...(test.category ? { category: test.category } : {}),
    url: canonical(test.path),
    ...(test.price !== null && test.price !== undefined
      ? { offers: { '@type': 'Offer', price: test.price, priceCurrency: 'INR', url: canonical(test.path) } }
      : {}),
  };
}
