'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { allTests, getTestBySlug } from '@/lib/catalogue';
import { TestDetail } from '@/components/catalogue/TestDetail';
import { EnquiryButton } from '@/components/site/EnquiryButton';

/**
 * Client-rendered fallback for tests that were added to the API after the last
 * static build: /tests/view?id=123 or /tests/view?slug=...
 */
function TestViewInner() {
  const params = useSearchParams();
  const slug = (params.get('slug') || params.get('id') || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 120);
  const [loaded, setLoaded] = React.useState(false);
  const test = slug ? getTestBySlug(slug) : undefined;
  const latest = React.useMemo(() => allTests()[0], []);

  React.useEffect(() => {
    setLoaded(true);
  }, []);

  if (!loaded) {
    return <div className="container-site py-20 text-center text-muted">Loading test details…</div>;
  }

  if (test) return <TestDetail test={test} />;

  return (
    <section className="container-site py-16">
      <nav aria-label="Breadcrumb" className="mb-4 text-[0.8rem] text-muted">
        <Link href="/tests" className="hover:text-navy-900">← All tests</Link>
      </nav>
      <h1 className="display-title text-[clamp(1.8rem,3.4vw,2.4rem)]">Test details not found in this build</h1>
      <p className="mt-3 max-w-[62ch] text-[0.96rem] leading-relaxed text-muted">
        This test may have been added after the website&apos;s latest catalogue update. Search the current catalogue or ask the team to
        confirm details, availability and pricing for this test.
      </p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <EnquiryButton context={{ kind: 'test', name: slug || 'Diagnostic test enquiry', price: null, category: null }} label="Enquire about this test" />
        <Link href="/tests" className="inline-flex h-11 items-center rounded-[10px] border border-line px-5 text-[0.9rem] font-bold text-navy-900 hover:border-teal-600">
          Search all tests
        </Link>
        {latest ? (
          <Link href={`/tests/${latest.slug}`} className="inline-flex h-11 items-center rounded-[10px] px-4 text-[0.88rem] font-bold text-blue-700 hover:underline">
            Or view {latest.name}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

export default function TestViewPage() {
  return (
    <React.Suspense fallback={<div className="container-site py-20 text-center text-muted">Loading test details…</div>}>
      <TestViewInner />
    </React.Suspense>
  );
}
