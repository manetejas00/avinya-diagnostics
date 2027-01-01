import type { Metadata } from 'next';
import { INSURANCE } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Health Insurance & Healthcare Assistance Guidance | Avinya Diagnostics',
    description:
      'General guidance on health insurance, cancer-related insurance enquiries, hospitalization coverage, Ayushman Bharat PM-JAY, MJPJAY, cashless treatment, documentation and eligibility assistance.',
    path: '/insurance',
  }),
  keywords:
    'health insurance guidance, cancer insurance enquiry, Ayushman Bharat PM-JAY, MJPJAY guidance, cashless treatment guidance, healthcare assistance',
};

export default function InsurancePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Insurance', path: '/insurance' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">{INSURANCE.eyebrow}</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Health insurance &amp; healthcare assistance</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">{INSURANCE.intro}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'insurance', label: 'health insurance' }} label={INSURANCE.cta.enquire} size="lg" />
            <EnquiryButton context={{ kind: 'insurance', label: 'healthcare scheme eligibility (PM-JAY / MJPJAY)' }} label={INSURANCE.cta.schemes} variant="outline" size="lg" />
            <EnquiryButton context={{ kind: 'insurance', label: 'free guidance request' }} label={INSURANCE.cta.guidance} variant="outline" size="lg" />
          </div>
          <div className="mt-6 rounded-[12px] border border-orange-200 bg-orange-50 p-5" role="note">
            <p className="text-[0.92rem] font-bold leading-relaxed text-orange-900">{INSURANCE.disclaimer}</p>
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INSURANCE.sections.map((s, index) => (
              <article key={s.title} className="rounded-[12px] border border-line bg-paper-50 p-5">
                <span className="text-[0.76rem] font-extrabold text-teal-700">{String(index + 1).padStart(2, '0')}</span>
                <h2 className="mt-1.5 text-[1rem] font-extrabold leading-snug text-navy-900">{s.title}</h2>
                {'text' in s && s.text ? <p className="mt-2 text-[0.88rem] leading-relaxed text-muted">{s.text}</p> : null}
                <div className="mt-3">
                  <EnquiryButton
                    context={{ kind: 'insurance', label: s.title }}
                    label="Ask about this"
                    variant="link"
                    size="sm"
                    showIcon={false}
                  />
                </div>
              </article>
            ))}
          </div>
          <p className="mt-6 max-w-[70ch] text-[0.86rem] leading-relaxed text-muted">
            Government schemes mentioned — Ayushman Bharat PM-JAY and Mahatma Jyotirao Phule Jan Arogya Yojana (MJPJAY) — are
            administered by the respective authorities. Eligibility and benefits are decided by those authorities. Guidance on this
            page and through enquiries is general information and documentation assistance only.
          </p>
        </div>
      </section>
    </>
  );
}
