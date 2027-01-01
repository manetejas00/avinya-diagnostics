import type { Metadata } from 'next';
import { IMAGING } from '@/content/site';
import { ImagingDetail } from '@/components/site/ImagingDetail';
import { breadcrumbJsonLd, faqJsonLd, pageMeta } from '@/lib/meta';

const item = IMAGING.items.find((entry) => entry.slug === '/mri-scan')!;
const sibling = IMAGING.items.find((entry) => entry.slug === '/ct-scan')!;

export const metadata: Metadata = {
  ...pageMeta({
    title: 'MRI Scan — Coming Soon | Avinya Diagnostics',
    description:
      'General educational information about MRI scans. MRI Scan is Coming Soon at Avinya Diagnostics; availability, pricing and booking are not yet confirmed.',
    path: '/mri-scan',
  }),
  keywords: 'MRI scan information, MRI Coming Soon, magnetic resonance imaging awareness, Maharashtra, Goa',
};

export default function MriScanPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'MRI Scan', path: '/mri-scan' }]),
            faqJsonLd(item.faqs.map((faq) => ({ question: faq.question, answer: faq.answer }))),
          ]),
        }}
      />
      <ImagingDetail item={item} sibling={sibling} />
    </>
  );
}
