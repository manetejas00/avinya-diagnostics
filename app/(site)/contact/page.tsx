import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import { SITE, FOUNDATION } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Contact | Avinya Diagnostics',
    description:
      'Contact Avinya Diagnostics for test enquiries, availability in Maharashtra and Goa, packages, cancer screening tests, eye care guidance and healthcare scheme guidance.',
    path: '/contact',
  }),
  keywords: 'contact Avinya Diagnostics, diagnostic test enquiry, Maharashtra diagnostic lab contact',
};

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">Contact</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Contact Avinya Diagnostics</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">
            No forms and no login — message or call the team directly. For test enquiries, use the enquiry button on the test
            page so the test name and listed price are added automatically.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'general' }} label="Enquire about tests & services" size="lg" />
            <a
              href={SITE.phoneTel}
              className="inline-flex h-13 items-center gap-2 rounded-[10px] border border-line bg-white px-5 text-[0.95rem] font-semibold text-navy-900 hover:border-teal-600"
            >
              <Phone className="h-4 w-4 text-teal-700" aria-hidden="true" /> {SITE.phoneDisplay}
            </a>
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-5 md:grid-cols-3">
          <div className="rounded-[12px] border border-line bg-paper-50 p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-[11px] bg-teal-50 text-teal-700">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-[1.05rem] font-extrabold text-navy-900">Test &amp; package enquiries</h2>
            <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">
              Search the catalogue, open the test and tap the enquiry button — the test details are prefilled.
            </p>
            <Link href="/tests" className="mt-3 inline-flex items-center gap-1.5 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700">
              Search tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-5">
            <h2 className="text-[1.05rem] font-extrabold text-navy-900">Coverage</h2>
            <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">
              Maharashtra &amp; Goa. City-level availability is confirmed on enquiry — {/* explicit */}
              <Link href="/service-areas" className="font-semibold text-blue-700 hover:underline">service areas</Link>.
            </p>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-5">
            <h2 className="text-[1.05rem] font-extrabold text-navy-900">Avinya Care Foundation</h2>
            <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">
              Patient support, health camps and donations are handled by Avinya Care Foundation — a separate organisation.
            </p>
            <a href={FOUNDATION.home} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700">
              Visit avinyacarefoundation.org ↗
            </a>
          </div>
        </div>

        <div className="container-site mt-8 flex flex-wrap gap-2.5">
          <EnquiryButton context={{ kind: 'insurance', label: 'health insurance and healthcare schemes' }} label="Insurance & scheme guidance" variant="outline" />
          <EnquiryButton context={{ kind: 'eyeCare' }} label="Eye care guidance" variant="outline" />
          <EnquiryButton context={{ kind: 'cancerScreening' }} label="Cancer screening enquiry" variant="outline" />
        </div>

        <p className="container-site mt-6 max-w-[66ch] text-[0.84rem] leading-relaxed text-muted">
          Please do not send medical reports, prescriptions or identity documents in an initial message. For urgent medical care,
          contact your nearest hospital or emergency service. This website is not an emergency service.
        </p>
      </section>
    </>
  );
}
