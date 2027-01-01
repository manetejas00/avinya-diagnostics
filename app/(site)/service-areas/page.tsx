import type { Metadata } from 'next';
import Link from 'next/link';
import { SERVICE_AREAS } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Service Areas — Maharashtra & Goa | Avinya Diagnostics',
    description:
      'Avinya Diagnostics serves Maharashtra and Goa. City-level availability is confirmed by enquiry — contact us to confirm service availability in your area.',
    path: '/service-areas',
  }),
  keywords: 'diagnostic services Maharashtra, diagnostic services Goa, service availability Maharashtra, Avinya Diagnostics locations',
};

export default function ServiceAreasPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Service Areas', path: '/service-areas' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">{SERVICE_AREAS.eyebrow}</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Service coverage</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">{SERVICE_AREAS.intro}</p>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-[12px] border border-line bg-paper-50 p-6">
            <h2 className="text-[1.1rem] font-extrabold text-navy-900">{SERVICE_AREAS.confirmedTitle}</h2>
            <ul className="mt-3 space-y-2 text-[0.96rem] text-ink">
              {SERVICE_AREAS.confirmed.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-[10px] border border-orange-200 bg-orange-50 p-4 text-[0.88rem] font-semibold leading-relaxed text-orange-900">
              {SERVICE_AREAS.pendingNote}
            </p>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-6">
            <h2 className="text-[1.1rem] font-extrabold text-navy-900">Confirm availability in your area</h2>
            <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">
              Share your city or pincode for availability, preparation instructions and appointment details. Do not send medical
              reports or identity documents in a first message.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <EnquiryButton context={{ kind: 'serviceArea' }} label="Check availability in your area" />
              <Link href="/tests" className="inline-flex h-11 items-center rounded-[10px] border border-line bg-white px-5 text-[0.9rem] font-bold text-navy-900 hover:border-teal-600">
                Search tests first
              </Link>
            </div>
            <p className="mt-4 text-[0.82rem] text-muted">
              Availability is confirmed per location. We do not claim nationwide availability.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
