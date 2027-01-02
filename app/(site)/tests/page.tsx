import type { Metadata } from 'next';
import { Suspense } from 'react';
import { allCategories, searchIndex, allTests } from '@/lib/catalogue';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { CatalogueBrowser } from '@/components/catalogue/CatalogueBrowser';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Diagnostic Tests | Avinya Diagnostics',
    description:
      'Explore affordable diagnostic test options and cancer-related tests with listed prices and preparation guidance. Maharashtra and Goa availability is confirmed on enquiry.',
    path: '/tests',
  }),
  keywords: 'diagnostic tests list, blood test prices, pathology tests Maharashtra, diagnostic tests Goa, Avinya Diagnostics tests',
};

export default function TestsPage() {
  const tests = searchIndex();
  const categories = allCategories().map((c) => ({ name: c.name, slug: c.slug }));
  const turnarounds: Record<string, number | null> = {};
  const homeCollection: Record<string, boolean> = {};
  for (const t of allTests()) {
    turnarounds[String(t.id)] = t.report_turnaround_hours;
    homeCollection[String(t.id)] = t.home_collection_available;
  }

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Tests', path: '/tests' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">Diagnostic catalogue</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Diagnostic tests</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">
            Search {tests.length} diagnostic tests across {categories.length} categories. Listed prices, sample types and
            reporting times are shown where published — no login or form needed.
          </p>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <Suspense fallback={<div className="rounded-[14px] border border-line bg-white p-8 text-center text-muted">Loading tests…</div>}>
            <CatalogueBrowser
              tests={tests}
              categories={categories}
              turnarounds={turnarounds}
              homeCollection={homeCollection}
            />
          </Suspense>
        </div>
      </section>
    </>
  );
}
