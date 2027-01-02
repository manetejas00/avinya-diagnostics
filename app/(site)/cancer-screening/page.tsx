import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CANCER_SCREENING, CANCER_MARKER_INITIATIVE } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Cancer Screening & Diagnostic Information | Avinya Diagnostics',
    description:
      'Medically reviewed-style information about breast, cervical, oral, prostate and colorectal cancer screening, risk factors, early warning signs and tumour marker tests from Avinya Diagnostics.',
    path: '/cancer-screening',
  }),
  keywords:
    'cancer screening tests, tumour marker tests, breast cervical oral prostate colorectal cancer awareness, cancer diagnostics Maharashtra',
};

export default function CancerScreeningPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Cancer Screening', path: '/cancer-screening' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site grid items-center gap-8 py-10 md:py-14 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <p className="eyebrow">{CANCER_SCREENING.eyebrow}</p>
            <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Cancer awareness &amp; screening information</h1>
            <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">{CANCER_SCREENING.intro}</p>
            <div className="mt-6 rounded-[12px] border border-orange-200 bg-orange-50 p-5" role="note">
              <p className="text-[0.95rem] font-bold leading-relaxed text-orange-900">{CANCER_SCREENING.disclaimer}</p>
            </div>
          </div>
          <figure className="overflow-hidden rounded-[16px] border border-line bg-white shadow-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/diagnostics/sample-collection-tube.jpg"
              alt="Labelled diagnostic sample tubes prepared in a pathology laboratory"
              width={900}
              height={650}
              className="aspect-[4/3] w-full object-cover"
              fetchPriority="high"
            />
            <figcaption className="border-t border-line px-4 py-3 text-[0.78rem] leading-relaxed text-muted">
              Illustrative diagnostic sample image. It supports general laboratory education and is not an image of a
              specific patient, cancer diagnosis or test result.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)]">Common cancer screening pathways</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CANCER_SCREENING.sections.map((s) => (
              <li key={s.title} className="flex flex-col rounded-[12px] border border-line bg-paper-50 p-5">
                <h3 className="text-[1.05rem] font-extrabold text-navy-900">{s.title}</h3>
                <p className="mt-2 flex-1 text-[0.9rem] leading-relaxed text-muted">{s.body}</p>
                <div className="mt-3">
                  <EnquiryButton context={{ kind: 'cancerScreening' }} variant="link" size="sm" label={s.link} showIcon={false} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-space bg-paper-50">
        <div className="container-site grid gap-8 lg:grid-cols-2">
          <article className="rounded-[12px] border border-line bg-white p-6">
            <h2 className="text-[1.15rem] font-extrabold text-navy-900">{CANCER_SCREENING.riskFactorsTitle}</h2>
            <ul className="mt-3 space-y-2 text-[0.94rem] leading-relaxed text-ink">
              {CANCER_SCREENING.riskFactors.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </article>
          <article className="rounded-[12px] border border-line bg-white p-6">
            <h2 className="text-[1.15rem] font-extrabold text-navy-900">{CANCER_SCREENING.warningSignsTitle}</h2>
            <ul className="mt-3 space-y-2 text-[0.94rem] leading-relaxed text-ink">
              {CANCER_SCREENING.warningSigns.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.84rem] text-muted">These signs can have many causes. They are not a diagnosis — discuss them with a qualified clinician.</p>
          </article>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)]">{CANCER_SCREENING.markersTitle}</h2>
          <p className="mt-4 max-w-[70ch] text-[0.98rem] leading-relaxed text-ink">{CANCER_SCREENING.markers}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'cancerScreening' }} label="Enquire about cancer screening tests" />
            <Link href="/tests?q=Cancer%20Marker" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-line px-5 text-[0.9rem] font-bold text-navy-900 hover:border-teal-600">
              Search cancer marker tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section-space bg-paper-50">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)]">{CANCER_SCREENING.stagesTitle}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CANCER_SCREENING.stages.map((stage, index) => (
              <li key={stage.name} className="rounded-[12px] border border-line bg-white p-5">
                <span className="text-[0.78rem] font-extrabold text-teal-700">{String(index + 1).padStart(2, '0')}</span>
                <h3 className="mt-1.5 text-[1.02rem] font-extrabold text-navy-900">{stage.name}</h3>
                <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">{stage.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site rounded-[14px] border border-teal-200 bg-teal-50 p-6 md:p-8">
          <p className="eyebrow">{CANCER_MARKER_INITIATIVE.eyebrow}</p>
          <h2 className="display-title mt-2 text-[clamp(1.4rem,2.4vw,1.9rem)]">{CANCER_MARKER_INITIATIVE.title}</h2>
          <p className="mt-3 max-w-[62ch] text-[0.96rem] leading-relaxed text-ink">{CANCER_MARKER_INITIATIVE.intro}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <EnquiryButton context={{ kind: 'cancerMarkers' }} label={CANCER_MARKER_INITIATIVE.ctaLabel} size="lg" />
            <span className="text-[0.82rem] text-muted">{CANCER_MARKER_INITIATIVE.note}</span>
          </div>
        </div>
      </section>
    </>
  );
}
