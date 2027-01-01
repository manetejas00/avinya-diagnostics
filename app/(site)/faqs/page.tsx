import type { Metadata } from 'next';
import { FAQS } from '@/content/site';
import { breadcrumbJsonLd, faqJsonLd, pageMeta } from '@/lib/meta';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Frequently Asked Questions | Avinya Diagnostics',
    description:
      'Answers about diagnostic test enquiries, prices, report time, tumour marker tests, MRI/CT coming soon, Maharashtra and Goa coverage, insurance guidance and privacy.',
    path: '/faqs',
  }),
  keywords: 'Avinya Diagnostics FAQ, diagnostic test enquiry, tumour marker test questions, report turnaround, service availability',
};

export default function FaqsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'FAQs', path: '/faqs' }]),
            faqJsonLd(FAQS.map((f) => ({ question: f.question, answer: f.answer }))),
          ]),
        }}
      />
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <p className="eyebrow">Help &amp; answers</p>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.9rem,3.6vw,2.8rem)]">Frequently asked questions</h1>
          <p className="mt-4 max-w-[64ch] text-[1.02rem] leading-relaxed text-muted">
            Clear answers about tests, prices, reporting, services and privacy. If your question is not covered, ask the team
            directly.
          </p>
          <div className="mt-5">
            <EnquiryButton context={{ kind: 'faq' }} label="Ask your question" />
          </div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-narrow mx-auto max-w-3xl">
          <div className="divide-y divide-line rounded-[12px] border border-line bg-paper-50">
            {FAQS.map((item) => (
              <details key={item.question} className="group">
                <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 px-5 py-4 font-bold text-navy-900 marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block text-[0.7rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">{item.category}</span>
                    <span className="mt-0.5 block">{item.question}</span>
                  </span>
                  <span className="shrink-0 text-teal-700 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="px-5 pb-5 text-[0.92rem] leading-relaxed text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-[0.84rem] leading-relaxed text-muted">
            Information on this website is for awareness and enquiry guidance only and is not a diagnosis. Tumour marker tests
            alone cannot diagnose or rule out cancer.
          </p>
        </div>
      </section>
    </>
  );
}
