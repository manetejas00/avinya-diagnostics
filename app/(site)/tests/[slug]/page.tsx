import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { allTests, formatRupees, getTestBySlug } from '@/lib/catalogue';
import { breadcrumbJsonLd, medicalTestJsonLd, pageMeta } from '@/lib/meta';
import { TestDetail } from '@/components/catalogue/TestDetail';

export function generateStaticParams() {
  const params: { slug: string }[] = [];
  for (const t of allTests()) {
    params.push({ slug: t.slug });
    params.push({ slug: String(t.id) });
    if (t.code) params.push({ slug: t.code.toLowerCase() });
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const test = getTestBySlug(slug);
  if (!test) {
    return pageMeta({ title: 'Test not found | Avinya Diagnostics', description: 'This diagnostic test could not be found.', path: `/tests/${slug}`, noindex: true });
  }
  const price = formatRupees(test.price);
  return pageMeta({
    title: `${test.name}${test.code ? ` (${test.code})` : ''} — Price, Preparation & Enquiry | Avinya Diagnostics`,
    description: `${test.name}${test.category_name ? ` in ${test.category_name}` : ''}: ${price ? `listed price ${price}, ` : ''}sample type, preparation guidance and enquiry details from Avinya Diagnostics.`,
    path: `/tests/${test.slug}`,
  });
}

export default async function TestDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const test = getTestBySlug(slug);
  if (!test) notFound();

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            medicalTestJsonLd({
              name: test.name,
              code: test.code,
              description: test.description,
              price: test.price,
              category: test.category_name,
              path: `/tests/${test.slug}`,
            }),
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Tests', path: '/tests' },
              { name: test.name, path: `/tests/${test.slug}` },
            ]),
          ]),
        }}
      />
      <TestDetail test={test} />
    </>
  );
}
