import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { allPackages, formatRupees, formatTurnaround, getPackageBySlug } from '@/lib/catalogue';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';
import { Price, RateLabel } from '@/components/site/Price';

export function generateStaticParams() {
  const params: { slug: string }[] = [];
  for (const p of allPackages()) {
    params.push({ slug: p.slug });
    params.push({ slug: String(p.id) });
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pkg = getPackageBySlug(slug);
  if (!pkg) return pageMeta({ title: 'Package not found | Avinya Diagnostics', description: 'Package not found.', path: `/health-packages/${slug}`, noindex: true });
  const price = formatRupees(pkg.price);
  return pageMeta({
    title: `${pkg.name}${price ? ` — ${price}` : ''} | Avinya Diagnostics`,
    description: `${pkg.name} health package${price ? ` at ${price}` : ''}: included tests, preparation and enquiry details from Avinya Diagnostics.`,
    path: `/health-packages/${pkg.slug}`,
  });
}

export default async function PackageDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pkg = getPackageBySlug(slug);
  if (!pkg) notFound();
  const price = formatRupees(pkg.price);
  const turnaround = formatTurnaround(pkg.report_turnaround_hours);

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Health Packages', path: '/health-packages' },
              { name: pkg.name, path: `/health-packages/${pkg.slug}` },
            ]),
          ),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-[0.8rem] text-muted">
            <Link href="/" className="hover:text-navy-900">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/health-packages" className="hover:text-navy-900">Health Packages</Link>
            <span aria-hidden="true">/</span>
            <span className="text-navy-900">{pkg.name}</span>
          </nav>
          <p className="eyebrow">Preventive health package</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.8rem,3.6vw,2.6rem)]">{pkg.name}</h1>
          {pkg.description ? <p className="mt-4 max-w-[62ch] text-[1rem] leading-relaxed text-muted">{pkg.description}</p> : null}
          <div className="mt-5 flex flex-wrap items-end gap-6">
            <div>
              <p className="text-[0.76rem] font-extrabold uppercase tracking-[0.08em] text-teal-700"><RateLabel /></p>
              <p className="price-num mt-0.5 text-[1.9rem] font-extrabold leading-none text-navy-900"><Price value={pkg.price} /></p>
            </div>
            <div>
              <p className="text-[0.76rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">Expected report time</p>
              <p className="mt-0.5 text-[1rem] font-bold text-navy-900">{turnaround ?? 'Confirm on enquiry'}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{
                    kind: 'package',
                    name: pkg.name,
                    category: 'Health Package',
                    includedTests: pkg.tests.map((test) => test.name).filter((name): name is string => Boolean(name)),
                  }} label="Enquire about this package" size="lg" />
            <Link href="/health-packages" className="inline-flex h-13 items-center gap-2 rounded-[10px] border border-line bg-white px-5 text-[0.9rem] font-semibold text-navy-900 hover:border-teal-600">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All packages
            </Link>
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <article className="rounded-[14px] border border-line bg-paper-50 p-6 md:p-8">
            <h2 className="text-[1.15rem] font-extrabold text-navy-900">Included tests</h2>
            {pkg.tests.length ? (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {pkg.tests.map((t, i) => (
                  <li key={`${t.id ?? t.name}-${i}`} className="flex items-start gap-2 rounded-[10px] border border-line bg-white px-4 py-3 text-[0.92rem] text-ink">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                    {t.name || 'Test confirmed on enquiry'}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">
                The included test list is confirmed by the team on enquiry.
              </p>
            )}
            <p className="mt-4 text-[0.84rem] leading-relaxed text-muted">
              Package availability, preparation requirements and final pricing are confirmed by the team before an appointment.
            </p>
          </article>
          <aside className="space-y-5">
            <div className="rounded-[14px] border border-line bg-paper-50 p-6">
              <h2 className="text-[1.05rem] font-extrabold text-navy-900">Ask about this package</h2>
              <p className="mt-2 text-[0.88rem] leading-relaxed text-muted">
                Share your location to confirm availability. Do not send medical reports in a first message.
              </p>
              <div className="mt-4">
                <EnquiryButton
                  context={{
                    kind: 'package',
                    name: pkg.name,
                    category: 'Health Package',
                    includedTests: pkg.tests.map((test) => test.name).filter((name): name is string => Boolean(name)),
                  }}
                  label="Ask about this package"
                  variant="outline"
                  className="w-full"
                />
              </div>
            </div>
            <div className="rounded-[14px] border border-line bg-paper-50 p-6">
              <h2 className="text-[1.05rem] font-extrabold text-navy-900">Helpful links</h2>
              <ul className="mt-3 space-y-2 text-[0.9rem]">
                <li><Link href="/tests" className="font-semibold text-blue-700 hover:underline">Search all diagnostic tests</Link></li>
                <li><Link href="/cancer-screening" className="font-semibold text-blue-700 hover:underline">Cancer screening guide</Link></li>
                <li><Link href="/consultation" className="font-semibold text-blue-700 hover:underline">Free guidance</Link></li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
