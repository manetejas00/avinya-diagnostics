import type { MetadataRoute } from 'next';
import { allPackages, allTests } from '@/lib/catalogue';
import { canonical } from '@/lib/meta';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes = ['/', '/tests', '/health-packages', '/cancer-screening', '/eye-care', '/insurance', '/consultation', '/service-areas', '/mri-scan', '/ct-scan', '/about', '/faqs', '/contact', '/ngo-support', '/services'];
  return [
    ...staticRoutes.map((path) => ({
      url: canonical(path),
      lastModified: now,
      changeFrequency: path === '/' ? ('weekly' as const) : ('monthly' as const),
      priority: path === '/' ? 1 : 0.7,
    })),
    ...allTests().map((t) => ({
      url: canonical(`/tests/${t.slug}`),
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...allPackages().map((p) => ({
      url: canonical(`/health-packages/${p.slug}`),
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
