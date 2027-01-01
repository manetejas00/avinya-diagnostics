import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Eye, HeartHandshake, IndianRupee, Microscope, Scan, ShieldCheck, Stethoscope } from 'lucide-react';
import { IMAGING } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Services | Avinya Diagnostics',
    description:
      'Diagnostic tests, preventive health packages, cancer screening guidance, eye care guidance, insurance support, free consultation guidance and service coverage from Avinya Diagnostics.',
    path: '/services',
  }),
  keywords: 'diagnostic services, pathology tests, health packages, cancer screening guidance, eye care guidance, Maharashtra, Goa',
};

const SERVICES = [
  { icon: Microscope, title: 'Diagnostic tests', text: 'Search the catalogue with prices, sample types, preparation guidance and reporting time.', href: '/tests', cta: 'Search tests' },
  { icon: ShieldCheck, title: 'Cancer screening guidance', text: 'Awareness, screening, diagnosis and monitoring explained — with the tumour marker disclaimer.', href: '/cancer-screening', cta: 'Cancer screening' },
  { icon: HeartHandshake, title: 'Preventive health packages', text: 'Active checkup packages with included tests and listed pricing.', href: '/health-packages', cta: 'View packages' },
  { icon: Eye, title: 'Eye care guidance', text: 'Eye health awareness, vision screening and eye check-up guidance.', href: '/eye-care', cta: 'Eye care' },
  { icon: IndianRupee, title: 'Health insurance guidance', text: 'General guidance on insurance, schemes (PM-JAY, MJPJAY), documentation and eligibility.', href: '/insurance', cta: 'Insurance guidance' },
  { icon: Stethoscope, title: 'Free consultation & guidance', text: 'General guidance across screening, tests, preventive care, eye care and healthcare schemes.', href: '/consultation', cta: 'Free guidance' },
];

export default function ServicesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">Services</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Services at Avinya Diagnostics</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">
            Everything you can explore and enquire about — without an account, login or form.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'general' }} label="Enquire about a service" size="lg" />
            <Link href="/tests" className="inline-flex h-13 items-center gap-1.5 rounded-[10px] border border-line bg-white px-5 text-[0.92rem] font-bold text-navy-900 hover:border-teal-600">
              Search diagnostic tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <li key={s.title} className="flex flex-col rounded-[12px] border border-line bg-paper-50 p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[11px] bg-teal-50 text-teal-700">
                    <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                  </span>
                  <h2 className="mt-3 text-[1.05rem] font-extrabold leading-snug text-navy-900">{s.title}</h2>
                  <p className="mt-1.5 flex-1 text-[0.9rem] leading-relaxed text-muted">{s.text}</p>
                  <Link href={s.href} className="mt-3 inline-flex items-center gap-1.5 text-[0.88rem] font-bold text-blue-700 hover:text-teal-700">
                    {s.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div id="imaging" className="mt-8 rounded-[14px] border border-line bg-paper-50 p-6 md:p-8">
            <div className="flex items-center gap-2">
              <Scan className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <h2 className="text-[1.15rem] font-extrabold text-navy-900">{IMAGING.title}</h2>
            </div>
            <p className="mt-2 max-w-[64ch] text-[0.94rem] leading-relaxed text-muted">{IMAGING.intro}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {IMAGING.items.map((item) => (
                <div key={item.name} className="flex flex-wrap items-center gap-2">
                  <EnquiryButton
                    context={{ kind: 'imaging', scan: item.name }}
                    label={`${IMAGING.ctaLabel} — ${item.name}`}
                    variant="outline"
                    size="sm"
                  />
                  <Link
                    href={item.slug}
                    className="inline-flex items-center gap-1 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700"
                  >
                    {item.name} details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
