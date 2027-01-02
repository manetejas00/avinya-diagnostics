import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, ClipboardList, FlaskConical, Home, Hospital, ShieldCheck, Timer } from 'lucide-react';
import type { CatalogueTest } from '@/lib/catalogue';
import { formatRupees, formatTurnaround, allPackages } from '@/lib/catalogue';
import { EnquiryButton } from '@/components/site/EnquiryButton';
import { Price, RateLabel } from '@/components/site/Price';
import { CANCER_SCREENING } from '@/content/site';

function Field({ label, value }: { label: string; value: React.ReactNode | null | undefined }) {
  return (
    <div className="rounded-[10px] border border-line bg-paper-50 p-4">
      <dt className="text-[0.74rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">{label}</dt>
      <dd className="mt-1 text-[0.94rem] leading-relaxed text-ink">{value || <span className="text-muted">Confirm via enquiry</span>}</dd>
    </div>
  );
}

export function TestDetail({ test }: { test: CatalogueTest }) {
  const price = formatRupees(test.price);
  const turnaround = formatTurnaround(test.report_turnaround_hours);
  const relatedPackages = allPackages().filter((p) => p.tests.some((t) => t.id === test.id || (t.name && test.name.toLowerCase().includes(t.name.toLowerCase()))));

  const missingFields: string[] = [];
  if (!test.description && !test.what_it_does) missingFields.push('description');
  if (!test.preparation_instructions) missingFields.push('preparation instructions');
  if (!test.report_turnaround_hours) missingFields.push('expected reporting time');
  if (test.price === null || test.price === undefined) missingFields.push('listed price');

  return (
    <>
      <section className="border-b border-line bg-paper-50">
        <div className="container-site py-10 md:py-14">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-[0.8rem] text-muted">
            <Link href="/" className="hover:text-navy-900">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/tests" className="hover:text-navy-900">Tests</Link>
            {test.category_slug ? (
              <>
                <span aria-hidden="true">/</span>
                <Link href={`/tests?cat=${test.category_slug}`} className="hover:text-navy-900">{test.category_name}</Link>
              </>
            ) : null}
            <span aria-hidden="true">/</span>
            <span className="text-navy-900">{test.name}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-line bg-white px-3 py-1 text-[0.74rem] font-bold text-teal-700">
              {test.category_name || 'Diagnostic test'}
            </span>
            {test.code ? (
              <span className="rounded-full border border-line bg-white px-3 py-1 font-mono text-[0.74rem] text-muted">{test.code}</span>
            ) : null}
            {test.home_collection_available ? (
              <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-[0.74rem] font-bold text-green-700">Home collection available</span>
            ) : null}
          </div>
          <h1 className="display-title mt-3 max-w-3xl text-[clamp(1.8rem,3.6vw,2.6rem)]">{test.name}</h1>
          <div className="mt-5 flex flex-wrap items-end gap-6">
            <div>
              <p className="text-[0.76rem] font-extrabold uppercase tracking-[0.08em] text-teal-700"><RateLabel /></p>
              <p className="price-num mt-0.5 text-[1.9rem] font-extrabold leading-none text-navy-900"><Price value={test.price} /></p>
              {test.discount_available && test.standard_amount ? (
                <p className="mt-1 text-[0.82rem] text-muted">
                  <span className="line-through"><Price value={test.standard_amount} /></span>
                  {test.discount_percent ? ` · ${test.discount_percent}% off` : ''}
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-[0.76rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">Expected report time</p>
              <p className="mt-0.5 text-[1rem] font-bold text-navy-900">{turnaround ?? 'Confirm on enquiry'}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <EnquiryButton
              context={{ kind: 'test', name: test.name, category: test.category_name }}
              label="Enquire about this test"
              size="lg"
            />
            <Link
              href="/tests"
              className="inline-flex h-13 items-center gap-2 rounded-[10px] border border-line bg-white px-5 text-[0.9rem] font-semibold text-navy-900 hover:border-teal-600"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All tests
            </Link>
          </div>
          <p className="mt-4 max-w-[64ch] text-[0.84rem] leading-relaxed text-muted">
            Availability and final pricing are confirmed by the team. {CANCER_SCREENING.disclaimer}
          </p>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container-site grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-5">
            <article className="rounded-[14px] border border-line bg-paper-50 p-6 md:p-8">
              <h2 className="text-[1.15rem] font-extrabold text-navy-900">About this test</h2>
              {test.description ? <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">{test.description}</p> : null}
              {test.what_it_does ? (
                <div className="mt-4">
                  <h3 className="text-[0.95rem] font-extrabold text-navy-900">What it measures</h3>
                  <p className="mt-1 text-[0.92rem] leading-relaxed text-muted">{test.what_it_does}</p>
                </div>
              ) : null}
              {test.why_it_is_done ? (
                <div className="mt-4">
                  <h3 className="text-[0.95rem] font-extrabold text-navy-900">Why it is done</h3>
                  <p className="mt-1 text-[0.92rem] leading-relaxed text-muted">{test.why_it_is_done}</p>
                </div>
              ) : null}
              {test.how_it_is_done ? (
                <div className="mt-4">
                  <h3 className="text-[0.95rem] font-extrabold text-navy-900">How it is done</h3>
                  <p className="mt-1 text-[0.92rem] leading-relaxed text-muted">{test.how_it_is_done}</p>
                </div>
              ) : null}
              {missingFields.length > 0 ? (
                <div className="mt-5 rounded-[10px] border border-orange-200 bg-orange-50 p-4 text-[0.88rem] leading-relaxed text-orange-900">
                  Some details for this test ({missingFields.join(', ')}) are not published yet. Please confirm them with the team
                  before your visit — use the enquiry button on this page.
                </div>
              ) : null}
            </article>

            <article className="rounded-[14px] border border-line bg-white p-6 md:p-8">
              <h2 className="text-[1.15rem] font-extrabold text-navy-900">Sample &amp; preparation</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Sample type" value={test.sample_type} />
                <Field label="Sample requirements" value={test.sample_requirements} />
                <Field label="Preparation instructions" value={test.preparation_instructions} />
                <Field label="Fasting requirements" value={test.preparation_instructions?.toLowerCase().includes('fast') ? test.preparation_instructions : null} />
              </dl>
              <p className="mt-3 text-[0.82rem] text-muted">Fasting guidance is confirmed by the team when not listed.</p>
            </article>

            <article className="rounded-[14px] border border-line bg-white p-6 md:p-8">
              <h2 className="text-[1.15rem] font-extrabold text-navy-900">Availability &amp; reporting</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Availability" value="Confirmed by enquiry for your location (Maharashtra & Goa)" />
                <Field label="Expected reporting time" value={turnaround} />
                <Field label="Home collection" value={test.home_collection_available ? 'Available where service coverage is confirmed' : 'Not listed — confirm via enquiry'} />
                <Field label="Price" value={price ? `${price} (listed)` : null} />
              </dl>
            </article>

            {relatedPackages.length > 0 ? (
              <article className="rounded-[14px] border border-line bg-white p-6 md:p-8">
                <h2 className="text-[1.15rem] font-extrabold text-navy-900">Included in packages</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {relatedPackages.map((p) => (
                    <li key={p.id} className="rounded-[10px] border border-line bg-paper-50 p-4">
                      <Link href={`/health-packages/${p.slug}`} className="font-extrabold text-navy-900 hover:text-blue-700">
                        {p.name}
                      </Link>
                      <p className="price-num mt-1 text-[0.9rem] font-bold text-teal-700"><Price value={p.price} /></p>
                    </li>
                  ))}
                </ul>
              </article>
            ) : null}
          </div>

          <aside className="space-y-5">
            <div className="rounded-[14px] border border-line bg-paper-50 p-6">
              <h2 className="text-[1.05rem] font-extrabold text-navy-900">Need help choosing?</h2>
              <p className="mt-2 text-[0.88rem] leading-relaxed text-muted">
                Ask the team about preparation, availability and appointment details for your location. Do not share medical reports
                in a first message.
              </p>
              <div className="mt-4 space-y-2.5">
                <EnquiryButton
                  context={{ kind: 'test', name: test.name, category: test.category_name }}
                  label="Ask about this test"
                  variant="outline"
                  className="w-full"
                />
                <Link
                  href="/consultation"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-5 text-[0.88rem] font-bold text-navy-900 hover:border-teal-600"
                >
                  Free guidance <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="rounded-[14px] border border-line bg-paper-50 p-6">
              <h2 className="text-[1.05rem] font-extrabold text-navy-900">Quick facts</h2>
              <ul className="mt-3 space-y-2.5 text-[0.88rem] text-ink">
                <li className="flex items-start gap-2"><FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" /> {test.category_name || 'Diagnostic test'}</li>
                <li className="flex items-start gap-2"><Timer className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" /> {turnaround ?? 'Report time on enquiry'}</li>
                <li className="flex items-start gap-2"><Hospital className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" /> Home collection {test.home_collection_available ? 'available' : 'on enquiry'}</li>
                <li className="flex items-start gap-2"><ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" /> Maharashtra &amp; Goa</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
