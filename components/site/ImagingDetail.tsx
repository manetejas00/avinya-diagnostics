import Link from 'next/link';
import { ArrowRight, Scan } from 'lucide-react';
import { IMAGING } from '@/content/site';
import { EnquiryButton } from '@/components/site/EnquiryButton';

type ImagingItem = (typeof IMAGING.items)[number];

/**
 * Shared presentation for the coming-soon /mri-scan and /ct-scan pages.
 * Educational content only — no fictional launch dates, prices or booking.
 */
export function ImagingDetail({ item, sibling }: { item: ImagingItem; sibling: ImagingItem }) {
  return (
    <>
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">{IMAGING.eyebrow}</p>
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[0.74rem] font-extrabold text-amber-900">
              {item.status}
            </span>
          </div>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">{item.name} — Coming Soon</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">{item.summary}</p>
          <p className="mt-3 max-w-[64ch] text-[0.95rem] font-semibold text-navy-900">
            {IMAGING.intro} {item.note} No launch date, price or booking availability is published yet.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton
              context={{ kind: 'imaging', scan: item.name }}
              label={`${IMAGING.ctaLabel} — ${item.name}`}
              size="lg"
            />
            <Link
              href={sibling.slug}
              className="inline-flex h-13 items-center gap-1.5 rounded-[10px] border border-line bg-white px-5 text-[0.92rem] font-bold text-navy-900 hover:border-teal-600"
            >
              {sibling.name} — Coming Soon <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <p className="eyebrow">General educational information</p>
          <h2 className="display-title mt-2 text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">About {item.name.toLowerCase()}</h2>
          <p className="mt-3 max-w-[64ch] text-[0.92rem] leading-relaxed text-muted">
            This information is general educational content, not medical advice, a diagnosis or a statement of service
            availability. A qualified healthcare professional should recommend and interpret any imaging examination.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {item.educational.map((entry) => (
              <li key={entry.title} className="rounded-[12px] border border-line bg-paper-50 p-5">
                <h3 className="flex items-center gap-2 text-[1rem] font-extrabold text-navy-900">
                  <Scan className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                  {entry.title}
                </h3>
                <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted">{entry.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-space bg-paper-50">
        <div className="container-narrow mx-auto max-w-3xl">
          <p className="eyebrow">Frequently asked questions</p>
          <h2 className="display-title mt-2 text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">{item.name} questions</h2>
          <div className="mt-6 divide-y divide-line rounded-[12px] border border-line bg-white">
            {item.faqs.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 px-5 py-4 font-bold text-navy-900 marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>{faq.question}</span>
                  <span className="shrink-0 text-teal-700 transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="px-5 pb-5 text-[0.92rem] leading-relaxed text-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <EnquiryButton
              context={{ kind: 'imaging', scan: item.name }}
              label={`${IMAGING.ctaLabel} — ${item.name}`}
              variant="outline"
            />
            <Link href="/services#imaging" className="text-[0.9rem] font-bold text-blue-700 hover:text-teal-700">
              View all services <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
