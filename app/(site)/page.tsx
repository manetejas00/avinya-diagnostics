import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  HeartHandshake,
  IndianRupee,
  MessageCircle,
  Microscope,
  Scan,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import {
  HERO,
  CANCER_SCREENING,
  CANCER_MARKER_INITIATIVE,
  EYE_CARE,
  INSURANCE,
  CONSULTATION,
  IMAGING,
  SERVICE_AREAS,
  WHY_CHOOSE,
  HOW_TO_ENQUIRE,
  AFFORDABLE,
  FOUNDATION_SECTION,
  FOUNDATION_LEADERSHIP,
  PARTNERS,
  FAQS,
  SITE,
} from '@/content/site';
import { allCategories, allPackages, formatRupees, formatTurnaround, allTests, popularTests, searchIndex } from '@/lib/catalogue';
import { Price } from '@/components/site/Price';
import { HelpingHands } from '@/components/site/HelpingHands';
import { faqJsonLd, breadcrumbJsonLd, organizationJsonLd, pageMeta } from '@/lib/meta';
import { TestSearch, PopularSearchChips } from '@/components/search/TestSearch';
import { EnquiryButton } from '@/components/site/EnquiryButton';

export const metadata: Metadata = {
  ...pageMeta({
    title: 'Avinya Diagnostics | Precision in Every Diagnosis',
    description:
      'Search diagnostic tests, health packages and prices from Avinya Diagnostics — cancer screening and tumour marker information, eye care guidance, insurance assistance and free consultation guidance for Maharashtra and Goa.',
    path: '/',
  }),
  keywords:
    'diagnostic tests Maharashtra, cancer screening tests, tumour marker tests, health packages, affordable diagnostics Goa, Avinya Diagnostics',
};

function Section({
  children,
  className,
  id,
  labelledBy,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  labelledBy?: string;
}) {
  return (
    <section id={id} className={`section-space scroll-mt-20 ${className ?? 'bg-white'}`} aria-labelledby={labelledBy}>
      <div className="container-site">{children}</div>
    </section>
  );
}

function Heading({ eyebrow, title, intro, id }: { eyebrow: string; title: string; intro?: string; id?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="display-title mt-2 text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)]">
        {title}
      </h2>
      {intro ? <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{intro}</p> : null}
    </div>
  );
}

export default function HomePage() {
  const tests = searchIndex();
  const categories = allCategories();
  const packages = allPackages();
  const popular = popularTests(8);
  const totalTests = allTests().length;
  const turnaroundMap: Record<string, number | null> = {};
  for (const t of allTests()) turnaroundMap[String(t.id)] = t.report_turnaround_hours;

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            organizationJsonLd,
            breadcrumbJsonLd([{ name: 'Home', path: '/' }]),
            faqJsonLd(FAQS.slice(0, 8).map((f) => ({ question: f.question, answer: f.answer }))),
          ]),
        }}
      />

      {/* 2. Healthcare-focused hero */}
      <section className="border-b border-line bg-white" aria-labelledby="home-hero-title">
        <div className="container-site grid items-start gap-10 py-10 md:py-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="eyebrow">{HERO.eyebrow}</p>
            <h1 id="home-hero-title" className="display-title mt-3 text-[clamp(2.25rem,1.35rem+3.8vw,4rem)]">
              {HERO.titleLines[0]}
              <br />
              <span className="text-teal-700">{HERO.titleLines[1]}</span>
            </h1>
            <p className="mt-4 max-w-[58ch] text-[1.02rem] leading-relaxed text-muted">{HERO.message}</p>
            <ul className="mt-5 grid gap-2 text-[0.88rem] text-muted">
              {HERO.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>

            {/* 3. Prominent diagnostic test search */}
            <div className="mt-7" id="search">
              <TestSearch tests={tests} size="hero" idPrefix="home-search" />
              <div className="mt-3">
                <PopularSearchChips targetInputId="home-search-input" />
              </div>
            </div>
          </div>

          <div>
            <div className="overflow-hidden rounded-[12px] border border-line bg-paper-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO.image}
                alt={HERO.imageAlt}
                width={1100}
                height={700}
                className="aspect-[16/10] w-full object-cover"
                fetchPriority="high"
              />
            </div>
            <p className="mt-2 text-right text-[0.76rem] text-muted">Illustrative healthcare photograph</p>
            <div className="mt-4 rounded-[12px] border border-line bg-paper-50 p-4">
              <p className="text-[0.82rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">Catalogue at a glance</p>
              <p className="mt-1 text-[0.9rem] text-ink">
                {totalTests} diagnostic tests across {categories.length} categories and {packages.length} health packages listed
                from the public catalogue.
              </p>
              <Link href="/tests" className="mt-2 inline-flex items-center gap-1.5 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700">
                Browse all tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Cancer screening and diagnostic services */}
      <Section id="cancer-screening" className="bg-paper-50" labelledBy="home-cancer-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading
            id="home-cancer-title"
            eyebrow={CANCER_SCREENING.eyebrow}
            title={CANCER_SCREENING.title}
            intro={CANCER_SCREENING.intro}
          />
          <Link href="/cancer-screening" className="inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-blue-700 hover:text-teal-700">
            Cancer screening guide <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CANCER_SCREENING.sections.map((s) => (
            <li key={s.title} className="flex flex-col rounded-[12px] border border-line bg-white p-4">
              <h3 className="text-[0.98rem] font-extrabold text-navy-900">{s.title}</h3>
              <p className="mt-1.5 flex-1 text-[0.84rem] leading-relaxed text-muted">{s.body}</p>
              <div className="mt-3">
                <EnquiryButton context={{ kind: 'cancerScreening' }} variant="link" size="sm" label={s.link} showIcon={false} />
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-[12px] border border-orange-200 bg-orange-50 p-5">
          <p className="text-[0.94rem] font-bold leading-relaxed text-orange-900">{CANCER_SCREENING.disclaimer}</p>
        </div>

        {/* Affordable cancer marker initiative (gated on verified pricing) */}
        <div className="mt-6 rounded-[14px] border border-teal-200 bg-teal-50 p-6">
          <p className="eyebrow">{CANCER_MARKER_INITIATIVE.eyebrow}</p>
          <h3 className="display-title mt-2 text-[clamp(1.25rem,1.1rem+.7vw,1.5rem)]">{CANCER_MARKER_INITIATIVE.title}</h3>
          <p className="mt-2 max-w-[62ch] text-[0.94rem] leading-relaxed text-ink">{CANCER_MARKER_INITIATIVE.intro}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <EnquiryButton context={{ kind: 'cancerMarkers' }} label={CANCER_MARKER_INITIATIVE.ctaLabel} />
            <span className="text-[0.82rem] text-muted">{CANCER_MARKER_INITIATIVE.note}</span>
          </div>
        </div>
      </Section>

      {/* 5. Popular diagnostic tests */}
      <Section className="bg-white" labelledBy="home-popular-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading id="home-popular-title" eyebrow="Popular diagnostic tests" title="Frequently enquired tests." />
          <Link href="/tests" className="inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-blue-700 hover:text-teal-700">
            View all {totalTests} tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map((t) => (
            <li key={t.id} className="flex flex-col rounded-[12px] border border-line bg-paper-50 p-4">
              <span className="text-[0.7rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">{t.category_name || 'Diagnostic test'}</span>
              <h3 className="mt-1.5 text-[0.95rem] font-extrabold leading-snug text-navy-900">
                <Link href={`/tests/${t.slug}`} className="hover:text-blue-700">{t.name}</Link>
              </h3>
              <p className="price-num mt-2 text-[1.05rem] font-extrabold text-navy-900"><Price value={t.price} /></p>
              <p className="text-[0.8rem] text-muted">{formatTurnaround(t.report_turnaround_hours) ?? 'Report time on enquiry'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/tests/${t.slug}`} className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-[0.82rem] font-bold text-navy-900 hover:border-teal-600">
                  View test
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* 6. Browse tests by category */}
      <Section className="bg-paper-50" labelledBy="home-categories-title">
        <Heading
          id="home-categories-title"
          eyebrow="Browse tests by category"
          title="Find tests by department."
          intro="Categories come from the public diagnostic catalogue. Select a category to see matching tests with listed prices."
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/tests?cat=${c.slug}`}
                className="flex h-full flex-col rounded-[12px] border border-line bg-white p-5 transition-colors hover:border-teal-600"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-teal-50 text-teal-700">
                  <Microscope className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-3 text-[1rem] font-extrabold text-navy-900">{c.name}</span>
                {c.description ? <span className="mt-1 text-[0.84rem] leading-relaxed text-muted">{c.description}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* 7. Preventive health packages */}
      <Section className="bg-white" labelledBy="home-packages-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading
            id="home-packages-title"
            eyebrow="Preventive health packages"
            title="Health checkup packages."
            intro="Active packages with verified pricing from the public catalogue."
          />
          <Link href="/health-packages" className="inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-blue-700 hover:text-teal-700">
            All packages <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((p) => (
            <li key={p.id} className="flex flex-col rounded-[12px] border border-line bg-paper-50 p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-blue-50 text-blue-700">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-[1.05rem] font-extrabold leading-snug text-navy-900">
                <Link href={`/health-packages/${p.slug}`} className="hover:text-blue-700">{p.name}</Link>
              </h3>
              {p.description ? <p className="mt-2 flex-1 text-[0.88rem] leading-relaxed text-muted">{p.description}</p> : null}
              <p className="price-num mt-3 text-[1.15rem] font-extrabold text-navy-900"><Price value={p.price} /></p>
              <p className="text-[0.8rem] text-muted">
                {p.tests.length ? `${p.tests.length} tests included` : 'Test list confirmed on enquiry'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/health-packages/${p.slug}`} className="inline-flex h-10 items-center rounded-[10px] border border-line bg-white px-3.5 text-[0.82rem] font-bold text-navy-900 hover:border-teal-600">
                  View package
                </Link>
                <EnquiryButton
                  context={{
                    kind: 'package',
                    name: p.name,
                    category: 'Health Package',
                    includedTests: p.tests.map((test) => test.name).filter((name): name is string => Boolean(name)),
                  }}
                  size="sm"
                  variant="outline"
                  label="Enquire"
                  showIcon={false}
                />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* 8. Affordable healthcare initiatives */}
      <Section className="bg-paper-50" labelledBy="home-affordable-title">
        <Heading id="home-affordable-title" eyebrow={AFFORDABLE.eyebrow} title={AFFORDABLE.title} />
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {AFFORDABLE.cards.map((card) => (
            <li key={card.title} className="rounded-[12px] border border-line bg-white p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-orange-50 text-orange-600">
                <IndianRupee className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-[1.02rem] font-extrabold text-navy-900">{card.title}</h3>
              <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted">{card.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* 9. Eye care services */}
      <Section className="bg-white" labelledBy="home-eye-title">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <Heading id="home-eye-title" eyebrow={EYE_CARE.eyebrow} title={EYE_CARE.title} intro={EYE_CARE.intro} />
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {EYE_CARE.education.slice(0, 4).map((item) => (
                <li key={item.title} className="flex items-start gap-2 text-[0.9rem] text-ink">
                  <Eye className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                  <span><strong>{item.title}</strong> — {item.text}</span>
                </li>
              ))}
            </ul>
            <Link href="/eye-care" className="mt-4 inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-blue-700 hover:text-teal-700">
              Eye care page <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-5 lg:max-w-xs">
            <p className="text-[0.9rem] font-extrabold text-navy-900">Partner service</p>
            <p className="mt-1 text-[0.86rem] text-muted">{EYE_CARE.partner.name}</p>
            <EnquiryButton context={{ kind: 'eyeCare' }} label="Ask about eye care" size="md" className="mt-4 w-full" />
          </div>
        </div>
      </Section>

      {/* 10. Health insurance guidance */}
      <Section className="bg-paper-50" labelledBy="home-insurance-title">
        <div className="rounded-[14px] border border-line bg-white p-6 md:p-8">
          <Heading id="home-insurance-title" eyebrow={INSURANCE.eyebrow} title={INSURANCE.title} intro={INSURANCE.intro} />
          <div className="mt-5 flex flex-wrap gap-2.5">
            <EnquiryButton context={{ kind: 'insurance', label: 'health insurance' }} label={INSURANCE.cta.enquire} />
            <EnquiryButton context={{ kind: 'insurance', label: 'healthcare scheme eligibility' }} label={INSURANCE.cta.schemes} variant="outline" />
            <Link href="/insurance" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-4 text-[0.88rem] font-bold text-blue-700 hover:text-teal-700">
              Insurance &amp; assistance page <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-4 text-[0.82rem] leading-relaxed text-muted">{INSURANCE.disclaimer}</p>
        </div>
      </Section>

      {/* 11. Free consultation and assistance */}
      <Section className="bg-white" labelledBy="home-consult-title">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div>
            <Heading id="home-consult-title" eyebrow={CONSULTATION.eyebrow} title={CONSULTATION.title} intro={CONSULTATION.intro} />
            <div className="mt-5 flex flex-wrap gap-2.5">
              <EnquiryButton context={{ kind: 'consultation' }} label="Request free guidance" />
              <Link href="/consultation" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-line px-4 text-[0.88rem] font-bold text-navy-900 hover:border-teal-600">
                Consultation page <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-3 text-[0.82rem] text-muted">{CONSULTATION.note}</p>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {CONSULTATION.categories.map((c) => (
              <li key={c.title} className="flex items-start gap-2 rounded-[10px] border border-line bg-paper-50 p-3 text-[0.86rem] font-semibold text-navy-900">
                <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                {c.title}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* 12. MRI and CT Scan — Coming Soon */}
      <Section className="bg-paper-50" labelledBy="home-imaging-title">
        <Heading id="home-imaging-title" eyebrow={IMAGING.eyebrow} title={IMAGING.title} intro={IMAGING.intro} />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {IMAGING.items.map((item) => (
            <li key={item.name} className="flex flex-col rounded-[12px] border border-line bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[1.05rem] font-extrabold text-navy-900">
                  <Scan className="h-5 w-5 text-teal-700" aria-hidden="true" /> {item.name}
                </span>
                <span className="rounded-full border border-line bg-paper-100 px-3 py-1 text-[0.72rem] font-bold text-navy-900">{item.status}</span>
              </div>
              <p className="mt-2 flex-1 text-[0.88rem] text-muted">{item.note}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <EnquiryButton context={{ kind: 'imaging', scan: item.name }} label={IMAGING.ctaLabel} variant="outline" size="sm" />
                <Link
                  href={item.slug}
                  className="inline-flex items-center gap-1 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700"
                >
                  Learn more <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* 13. Maharashtra and Goa service coverage */}
      <Section className="bg-white" labelledBy="home-areas-title">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <Heading id="home-areas-title" eyebrow={SERVICE_AREAS.eyebrow} title={SERVICE_AREAS.title} intro={SERVICE_AREAS.intro} />
            <div className="mt-5 flex flex-wrap gap-2.5">
              <EnquiryButton context={{ kind: 'serviceArea' }} label="Check availability in your area" variant="outline" />
              <Link href="/service-areas" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-4 text-[0.88rem] font-bold text-blue-700 hover:text-teal-700">
                Service areas <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="rounded-[12px] border border-line bg-paper-50 p-5">
            <p className="text-[0.9rem] font-extrabold text-navy-900">{SERVICE_AREAS.confirmedTitle}</p>
            <ul className="mt-2 grid gap-1.5 text-[0.9rem] text-ink">
              {SERVICE_AREAS.confirmed.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
            <p className="mt-3 text-[0.82rem] leading-relaxed text-muted">{SERVICE_AREAS.pendingNote}</p>
          </div>
        </div>
      </Section>

      {/* 14. How to enquire */}
      <Section className="bg-paper-50" labelledBy="home-enquire-title">
        <Heading id="home-enquire-title" eyebrow={HOW_TO_ENQUIRE.eyebrow} title={HOW_TO_ENQUIRE.title} />
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {HOW_TO_ENQUIRE.steps.map((step, index) => (
            <li key={step} className="flex gap-3 rounded-[12px] border border-line bg-white p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[0.85rem] font-extrabold text-white">{index + 1}</span>
              <p className="text-[0.92rem] leading-relaxed text-ink">{step}</p>
            </li>
          ))}
        </ol>
        <div className="mt-5">
          <EnquiryButton context={{ kind: 'general' }} label="Start an enquiry" />
        </div>
      </Section>

      {/* 15. Why choose Avinya Diagnostics */}
      <Section className="bg-white" labelledBy="home-why-title">
        <Heading id="home-why-title" eyebrow={WHY_CHOOSE.eyebrow} title={WHY_CHOOSE.title} />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE.points.map((point) => (
            <li key={point.title} className="rounded-[12px] border border-line bg-paper-50 p-5">
              <ShieldCheck className="h-5 w-5 text-green-600" aria-hidden="true" />
              <h3 className="mt-3 text-[0.98rem] font-extrabold text-navy-900">{point.title}</h3>
              <p className="mt-1.5 text-[0.86rem] leading-relaxed text-muted">{point.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* 16. Avinya Care Foundation introduction */}
      <Section className="bg-paper-50" labelledBy="home-foundation-title">
        <Heading id="home-foundation-title" eyebrow={FOUNDATION_SECTION.eyebrow} title={FOUNDATION_SECTION.title} intro={FOUNDATION_SECTION.intro} />
        <div className="mt-6 flex flex-wrap gap-2.5">
          {FOUNDATION_SECTION.links.slice(0, 4).map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-line bg-white px-4 text-[0.86rem] font-bold text-navy-900 hover:border-teal-600"
            >
              {link.label} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ))}
          <Link href="/ngo-support" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-4 text-[0.88rem] font-bold text-blue-700 hover:text-teal-700">
            About the Foundation <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>

      {/* 17. Foundation leadership and team */}
      <Section className="bg-white" labelledBy="home-leadership-title">
        <Heading
          id="home-leadership-title"
          eyebrow="Foundation leadership & team"
          title="Avinya Care Foundation leadership."
          intro="These are Avinya Care Foundation trustees and advisors — not Avinya Diagnostics doctors or laboratory professionals."
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FOUNDATION_LEADERSHIP.map((person) => (
            <li key={person.name} className="overflow-hidden rounded-[12px] border border-line bg-paper-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={person.image}
                alt={person.imageAlt}
                width={400}
                height={400}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              <div className="p-4">
                <p className="text-[1rem] font-extrabold text-navy-900">{person.name}</p>
                <p className="mt-0.5 text-[0.85rem] font-semibold text-teal-700">{person.role} · Avinya Care Foundation</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <HelpingHands />

      {/* 18. Healthcare partners */}
      <Section className="bg-paper-50" labelledBy="home-partners-title">
        <Heading id="home-partners-title" eyebrow="Healthcare partners" title="Partners we work with." />
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {PARTNERS.map((p) => (
            <li key={p.name} className="rounded-[12px] border border-line bg-white p-5">
              <p className="text-[0.98rem] font-extrabold text-navy-900">{p.name}</p>
              <p className="mt-1 text-[0.84rem] text-muted">{p.note}</p>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700"
              >
                Visit partner website <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </Section>

      {/* 19. Frequently asked questions */}
      <Section className="bg-white" labelledBy="home-faq-title">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <Heading id="home-faq-title" eyebrow="Frequently asked questions" title="Answers before you enquire." />
            <Link href="/faqs" className="mt-4 inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-blue-700 hover:text-teal-700">
              View all FAQs <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="divide-y divide-line rounded-[12px] border border-line bg-paper-50">
            {FAQS.slice(0, 6).map((item) => (
              <details key={item.question} className="group">
                <summary className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 px-5 py-4 font-bold text-navy-900 marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <span className="text-teal-700 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="px-5 pb-5 text-[0.92rem] leading-relaxed text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      {/* 20. Contact information */}
      <Section className="bg-paper-50" labelledBy="home-contact-title">
        <Heading id="home-contact-title" eyebrow="Contact information" title="Talk to the Avinya Diagnostics team." />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <a href={SITE.phoneTel} className="rounded-[12px] border border-line bg-white p-5 hover:border-teal-600">
            <span className="flex h-11 w-11 items-center justify-center rounded-[11px] bg-teal-50 text-teal-700">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-3 block text-[0.72rem] font-extrabold uppercase tracking-[0.09em] text-teal-700">Call the team</span>
            <span className="mt-1 block text-[1.05rem] font-extrabold text-navy-900">{SITE.phoneDisplay}</span>
            <span className="mt-1 block text-[0.82rem] leading-relaxed text-muted">Enquiries for Maharashtra &amp; Goa</span>
          </a>
          <div className="rounded-[12px] border border-line bg-white p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-[11px] bg-blue-50 text-blue-700">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-3 block text-[0.72rem] font-extrabold uppercase tracking-[0.09em] text-teal-700">Enquire about a test</span>
            <p className="mt-1 text-[0.9rem] text-muted">Use the search above or open any test page for a contextual enquiry button.</p>
            <Link href="/tests" className="mt-2 inline-flex items-center gap-1.5 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700">
              Search tests <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-[12px] border border-line bg-white p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-[11px] bg-[#e8f5ee] text-green-700">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-3 block text-[0.72rem] font-extrabold uppercase tracking-[0.09em] text-teal-700">More help</span>
            <p className="mt-1 text-[0.9rem] text-muted">Contact page, FAQs and free consultation guidance.</p>
            <Link href="/contact" className="mt-2 inline-flex items-center gap-1.5 text-[0.86rem] font-bold text-blue-700 hover:text-teal-700">
              Contact page <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}
