import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { allPackages, formatRupees, formatTurnaround } from '@/lib/catalogue';
import { Price } from '@/components/site/Price';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Preventive Health Packages | Avinya Diagnostics',
    description:
      'Explore health packages from Avinya Diagnostics with listed pricing, included tests and enquiry details. Maharashtra and Goa availability is confirmed on enquiry.',
    path: '/health-packages',
  }),
  keywords: 'health checkup packages, preventive health packages Maharashtra, full body checkup, Avinya Diagnostics packages',
};

export default function HealthPackagesPage() {
  const packages = allPackages();
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Health Packages', path: '/health-packages' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">Preventive health packages</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Health packages</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">
            {packages.length} active health checkup packages from the Avinya Diagnostics catalogue. Prices and included tests are
            shown where published — no login needed.
          </p>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          {packages.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-line bg-paper-50 p-10 text-center">
              <h2 className="text-[1.1rem] font-extrabold text-navy-900">Packages are being updated</h2>
              <p className="mx-auto mt-2 max-w-md text-[0.92rem] text-muted">
                Ask the team about currently available health checkup packages, prices and preparation instructions.
              </p>
              <div className="mt-4 flex justify-center">
                <EnquiryButton context={{ kind: 'service', name: 'Health package enquiry', category: 'Health Packages' }} label="Ask about packages" />
              </div>
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((p) => (
                <li key={p.id} className="flex flex-col rounded-[14px] border border-line bg-paper-50 p-6">
                  <h2 className="text-[1.1rem] font-extrabold leading-snug text-navy-900">
                    <Link href={`/health-packages/${p.slug}`} className="hover:text-blue-700">{p.name}</Link>
                  </h2>
                  {p.description ? <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">{p.description}</p> : null}
                  <p className="price-num mt-4 text-[1.5rem] font-extrabold leading-none text-navy-900"><Price value={p.price} /></p>
                  <p className="mt-1 text-[0.82rem] text-muted">
                    {p.tests.length ? `${p.tests.length} tests included` : 'Test list confirmed on enquiry'}
                    {p.report_turnaround_hours ? ` · ${formatTurnaround(p.report_turnaround_hours)}` : ''}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/health-packages/${p.slug}`} className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-[0.84rem] font-bold text-navy-900 hover:border-teal-600">
                      View package <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <EnquiryButton
                      context={{
                        kind: 'package',
                        name: p.name,
                        category: 'Health Package',
                        includedTests: p.tests.map((test) => test.name).filter((name): name is string => Boolean(name)),
                      }}
                      label="Enquire"
                      size="sm"
                      variant="outline"
                      showIcon={false}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
