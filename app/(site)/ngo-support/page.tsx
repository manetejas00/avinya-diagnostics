import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { FOUNDATION, FOUNDATION_LEADERSHIP, SITE } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Avinya Care Foundation | Avinya Diagnostics',
    description:
      'Avinya Care Foundation is a registered public charitable trust established in 2022, focused on cancer awareness, early screening, patient support and healthcare initiatives.',
    path: '/ngo-support',
  }),
  keywords: 'Avinya Care Foundation, NGO cancer awareness Maharashtra, patient support, free membership, health camps',
};

const LINKS = [
  { label: 'About Avinya Care Foundation', href: FOUNDATION.about },
  { label: 'Our Mission', href: FOUNDATION.mission },
  { label: 'Cancer Awareness', href: FOUNDATION.services },
  { label: 'Health Camps', href: FOUNDATION.camps },
  { label: 'Patient Support', href: FOUNDATION.assistance },
  { label: 'Free Membership', href: FOUNDATION.members },
  { label: 'Donations', href: FOUNDATION.donate },
];

export default function NgoSupportPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Avinya Care Foundation', path: '/ngo-support' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <div className="flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SITE.logo} alt="Avinya Diagnostics logo" width={56} height={56} className="h-14 w-14 rounded-full" />
            <div>
              <p className="eyebrow">Our Foundation</p>
              <h1 className="display-title text-[clamp(1.9rem,3.6vw,2.8rem)]">Avinya Care Foundation</h1>
            </div>
          </div>
          <p className="mt-5 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">
            No one should face a health crisis alone. Avinya Care Foundation is a registered public charitable trust
            established in 2022, focused on cancer awareness, early screening, preventive healthcare, affordable healthcare and
            patient support across Maharashtra.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a
              href={FOUNDATION.home}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-1.5 rounded-[10px] bg-teal-700 px-5 text-[0.92rem] font-bold text-white hover:bg-teal-600"
            >
              Visit avinyacarefoundation.org <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <EnquiryButton context={{ kind: 'general' }} label="Ask Avinya Diagnostics" variant="outline" size="md" />
          </div>
          <p className="mt-4 max-w-[66ch] text-[0.84rem] leading-relaxed text-muted">
            Avinya Care Foundation and Avinya Diagnostics are separate organisations. Medical records, bookings, payments and
            reports remain separate in each organisation.
          </p>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="display-title text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">Healthcare initiatives &amp; patient assistance</h2>
            <ul className="mt-4 space-y-2 text-[0.95rem] leading-relaxed text-ink">
              <li>• Cancer awareness and early-screening initiatives.</li>
              <li>• Community health camps announced with confirmed details.</li>
              <li>• Patient support and care navigation enquiries.</li>
              <li>• Free foundation membership and community participation.</li>
              <li>• Donations and proposed community health campaigns.</li>
            </ul>
            <p className="mt-4 text-[0.88rem] leading-relaxed text-muted">
              Availability, eligibility and any funding are confirmed individually by the foundation team.
            </p>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-6">
            <h2 className="text-[1.1rem] font-extrabold text-navy-900">Explore the Foundation</h2>
            <ul className="mt-3 grid gap-2">
              {LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[0.92rem] font-semibold text-blue-700 hover:text-teal-700"
                  >
                    {link.label} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section-space bg-paper-50">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">Foundation leadership and team</h2>
          <p className="mt-2 text-[0.88rem] text-muted">
            Avinya Care Foundation trustees and advisors — clearly distinct from Avinya Diagnostics doctors or laboratory
            professionals.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FOUNDATION_LEADERSHIP.map((person) => (
              <li key={person.name} className="overflow-hidden rounded-[12px] border border-line bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={person.image}
                  alt={person.imageAlt}
                  width={400}
                  height={400}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                <div className="p-4">
                  <p className="text-[1rem] font-extrabold text-navy-900">{person.name}</p>
                  <p className="mt-0.5 text-[0.85rem] font-semibold text-teal-700">{person.role} · Avinya Care Foundation</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
