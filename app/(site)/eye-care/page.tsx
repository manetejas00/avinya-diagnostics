import type { Metadata } from 'next';
import { ArrowUpRight, Eye } from 'lucide-react';
import { EYE_CARE } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Eye Care Services & Guidance | Avinya Diagnostics',
    description:
      'Eye health awareness, vision screening guidance, cataract and diabetic eye care information, eye check-up and eye specialist consultation guidance from Avinya Diagnostics.',
    path: '/eye-care',
  }),
  keywords: 'eye care guidance, vision screening, cataract guidance, diabetic eye care awareness, eye checkup assistance',
};

export default function EyeCarePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Eye Care', path: '/eye-care' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">{EYE_CARE.eyebrow}</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Eye care</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">{EYE_CARE.intro}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'eyeCare' }} label="Ask about eye care" size="lg" />
            <EnquiryButton context={{ kind: 'eyeCare' }} label="Eye check-up assistance" variant="outline" size="lg" />
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="eyebrow">Available now</p>
            <h2 className="display-title mt-2 text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">{EYE_CARE.availableTitle}</h2>
            <p className="mt-3 text-[0.92rem] text-muted">
              These are the eye care guidance services currently offered through Avinya Diagnostics. Eye procedures and surgery
              are not offered through this website.
            </p>
            <ul className="mt-4 grid gap-2">
              {EYE_CARE.available.map((item) => (
                <li key={item} className="flex items-start gap-2.5 rounded-[10px] border border-line bg-paper-50 p-4 text-[0.95rem] font-semibold text-navy-900">
                  <Eye className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <EnquiryButton context={{ kind: 'eyeCare' }} label="Enquire about available eye care guidance" variant="outline" />
            </div>
          </div>

          <div className="rounded-[12px] border border-line bg-paper-50 p-6">
            <p className="eyebrow">Eye care partner</p>
            <h2 className="mt-2 text-[1.15rem] font-extrabold text-navy-900">{EYE_CARE.partner.name}</h2>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">{EYE_CARE.partner.note}</p>
            <a
              href={EYE_CARE.partner.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-[0.88rem] font-bold text-blue-700 hover:text-teal-700"
            >
              Partner website <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section className="section-space bg-paper-50">
        <div className="container-site">
          <p className="eyebrow">Educational information</p>
          <h2 className="display-title mt-2 text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">{EYE_CARE.educationTitle}</h2>
          <p className="mt-3 max-w-[64ch] text-[0.92rem] leading-relaxed text-muted">
            Educational content only — not a diagnosis or treatment advice. Discuss symptoms with a qualified eye care professional.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EYE_CARE.education.map((item) => (
              <li key={item.title} className="rounded-[12px] border border-line bg-white p-5">
                <h3 className="text-[1rem] font-extrabold text-navy-900">{item.title}</h3>
                <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
