import type { Metadata } from 'next';
import { IMAGING } from '@/content/site';
import { ImagingDetail } from '@/components/site/ImagingDetail';
import { breadcrumbJsonLd, faqJsonLd, pageMeta } from '@/lib/meta';

const item = IMAGING.items.find((entry) => entry.slug === '/ct-scan')!;
const sibling = IMAGING.items.find((entry) => entry.slug === '/mri-scan')!;

export const metadata: Metadata = {
  ...pageMeta({
    title: 'CT Scan — Coming Soon | Avinya Diagnostics',
    description:
      'General educational information about CT scans. CT Scan is Coming Soon at Avinya Diagnostics; availability, pricing and booking are not yet confirmed.',
    path: '/ct-scan',
  }),
  keywords: 'CT scan information, CT Scan Coming Soon, computed tomography awareness, Maharashtra, Goa',
};

export default function CtScanPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'CT Scan', path: '/ct-scan' }]),
            faqJsonLd(item.faqs.map((faq) => ({ question: faq.question, answer: faq.answer }))),
          ]),
        }}
      />
      <ImagingDetail item={item} sibling={sibling} />
    </>
  );
}
