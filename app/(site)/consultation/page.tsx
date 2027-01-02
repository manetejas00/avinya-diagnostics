import type { Metadata } from 'next';
import { CONSULTATION } from '@/content/site';
import { breadcrumbJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Free Consultation & Guidance | Avinya Diagnostics',
    description:
      'Free guidance on cancer screening, diagnostic tests, preventive healthcare, eye care, healthcare schemes, insurance information, patient support and diagnostic report guidance.',
    path: '/consultation',
  }),
  keywords: 'free consultation guidance, diagnostic test guidance, healthcare scheme assistance, patient support guidance',
};

export default function ConsultationPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Consultation', path: '/consultation' }])),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">{CONSULTATION.eyebrow}</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Free consultation &amp; guidance</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">{CONSULTATION.intro}</p>
          <p className="mt-3 max-w-[64ch] rounded-[10px] border border-line bg-white p-4 text-[0.9rem] font-semibold text-ink">
            {CONSULTATION.note}
          </p>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site">
          <h2 className="display-title text-[clamp(1.25rem,1.05rem+.9vw,1.5rem)]">What can you ask about?</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CONSULTATION.categories.map((c) => (
              <li key={c.title} className="flex flex-col rounded-[12px] border border-line bg-paper-50 p-5">
                <h3 className="text-[1rem] font-extrabold leading-snug text-navy-900">{c.title}</h3>
                <div className="mt-3">
                  <EnquiryButton
                    context={{ kind: 'consultation', label: c.title }}
                    label="Ask about this"
                    variant="outline"
                    size="sm"
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 rounded-[12px] border border-line bg-paper-50 p-5 text-[0.88rem] leading-relaxed text-muted">
            Free guidance is general assistance about services, preparation, availability and healthcare schemes. It does not
            replace an examination or consultation with a qualified healthcare professional. For urgent symptoms, contact your
            nearest hospital or emergency service.
          </div>
        </div>
      </section>
    </>
  );
}
