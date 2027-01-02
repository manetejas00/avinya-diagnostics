import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ABOUT, SITE, FOUNDATION_SECTION, FOUNDATION_LEADERSHIP, PARTNERS } from '@/content/site';
import { breadcrumbJsonLd, pageMeta, organizationJsonLd } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';
import { HelpingHands } from '@/components/site/HelpingHands';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'About Avinya Diagnostics | Precision in Every Diagnosis',
    description:
      'About Avinya Diagnostics — cancer-related testing information and affordable diagnostic test options for Maharashtra and Goa, with location availability confirmed on enquiry.',
    path: '/about',
  }),
  keywords: 'about Avinya Diagnostics, diagnostic platform Maharashtra, cancer diagnostics Goa, preventive healthcare',
};

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([organizationJsonLd, breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])]),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">About us</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">{ABOUT.title}</h1>
          <p className="mt-3 text-[1.05rem] font-semibold text-teal-700">{ABOUT.lead}</p>
          {ABOUT.paragraphs.map((p) => (
            <p key={p} className="mt-4 max-w-[64ch] text-[0.98rem] leading-relaxed text-ink">
              {p}
            </p>
          ))}
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'general' }} label="Contact the team" size="lg" />
            <a href={FOUNDATION_SECTION.links[0].href} target="_blank" rel="noopener noreferrer" className="inline-flex h-13 items-center gap-1.5 rounded-[10px] border border-line bg-white px-5 text-[0.9rem] font-semibold text-navy-900 hover:border-teal-600">
              Avinya Care Foundation ↗
            </a>
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="display-title text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">What you can do here</h2>
            <ul className="mt-4 space-y-2 text-[0.95rem] text-ink">
              <li>• Search diagnostic tests, prices and preparation instructions without an account.</li>
              <li>• Browse preventive health packages from the public catalogue.</li>
              <li>• Read cancer screening and tumour marker information with clear disclaimers.</li>
              <li>• Ask about any test, package or service directly with one contextual enquiry button.</li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/tests" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-line px-4 text-[0.88rem] font-bold text-navy-900 hover:border-teal-600">
                Explore tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/cancer-screening" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-line px-4 text-[0.88rem] font-bold text-navy-900 hover:border-teal-600">
                Cancer screening <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-6">
            <h2 className="text-[1.1rem] font-extrabold text-navy-900">Our relationship with Avinya Care Foundation</h2>
            <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{FOUNDATION_SECTION.intro}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {FOUNDATION_SECTION.links.slice(0, 5).map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="text-[0.84rem] font-bold text-blue-700 hover:underline">
                  {l.label} ↗
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-space bg-paper-50">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">Foundation leadership</h2>
          <p className="mt-2 text-[0.88rem] text-muted">Avinya Care Foundation trustees and advisors — not Avinya Diagnostics doctors or laboratory professionals.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FOUNDATION_LEADERSHIP.map((person) => (
              <li key={person.name} className="rounded-[12px] border border-line bg-white p-4">
                <p className="text-[1rem] font-extrabold text-navy-900">{person.name}</p>
                <p className="mt-0.5 text-[0.85rem] font-semibold text-teal-700">{person.role} · Avinya Care Foundation</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <HelpingHands />

      <section className="section-space bg-white">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">Healthcare partners</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {PARTNERS.map((p) => (
              <li key={p.name} className="rounded-[12px] border border-line bg-paper-50 p-5">
                <p className="text-[0.98rem] font-extrabold text-navy-900">{p.name}</p>
                <p className="mt-1 text-[0.84rem] text-muted">{p.note}</p>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex text-[0.86rem] font-bold text-blue-700 hover:underline">
                  Website ↗
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[0.84rem] text-muted">Phone: {SITE.phoneDisplay} · {SITE.slogan}</p>
        </div>
      </section>
    </>
  );
}
