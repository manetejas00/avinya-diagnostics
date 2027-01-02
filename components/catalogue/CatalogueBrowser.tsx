'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, CornerDownLeft, Filter, Search, X, FlaskConical, Droplet, HeartPulse, Microscope, Dna, TestTube2, ShieldCheck } from 'lucide-react';
import type { SearchIndexEntry } from '@/lib/catalogue';
import { formatRupees, formatTurnaround } from '@/lib/catalogue';
import { searchTests } from '@/lib/fuzzy';
import { POPULAR_TEST_QUERIES } from '@/content/site';
import { EnquiryButton } from '@/components/site/EnquiryButton';
import { useLanguage } from '@/components/site/LanguageProvider';
import { localeForLang, RATE_LABELS } from '@/lib/i18n';

interface CategoryOption {
  name: string;
  slug: string;
}

interface CatalogueBrowserProps {
  tests: SearchIndexEntry[];
  categories: CategoryOption[];
  turnarounds: Record<string, number | null>;
  homeCollection: Record<string, boolean>;
  pageSize?: number;
}

type SortKey = 'relevance' | 'name' | 'price_asc' | 'price_desc';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  hematology: Droplet,
  biochemistry: FlaskConical,
  endocrinology: HeartPulse,
  'serology-immunology': ShieldCheck,
  'microbiology-culture': Microscope,
  'histopathology-cytology': TestTube2,
  'molecular-diagnostics': Dna,
};

function CategoryIcon({ slug, className = 'h-4 w-4' }: { slug?: string | null; className?: string }) {
  const Icon = (slug && CATEGORY_ICONS[slug]) || TestTube2;
  return <Icon className={className} aria-hidden="true" />;
}

export function CatalogueBrowser({ tests, categories, turnarounds, homeCollection, pageSize = 12 }: CatalogueBrowserProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { lang } = useLanguage();
  const labels = RATE_LABELS[lang];
  const locale = localeForLang(lang);
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('cat') || '';

  const [query, setQuery] = React.useState(initialQuery);
  const [category, setCategory] = React.useState(initialCategory);
  const [sort, setSort] = React.useState<SortKey>('relevance');
  const [visible, setVisible] = React.useState(pageSize);
  const [selected, setSelected] = React.useState<Record<number, SearchIndexEntry>>({});
  const [suggestOpen, setSuggestOpen] = React.useState(false);
  const [activeSuggestion, setActiveSuggestion] = React.useState(-1);
  const searchWrapRef = React.useRef<HTMLDivElement>(null);
  const suggestListId = 'catalogue-search-listbox';

  // Autocomplete suggestions reuse the same typo-tolerant fuzzy engine as hero search.
  const suggestions = React.useMemo(
    () => (query.trim().length > 0 ? searchTests(query, tests, 8) : []),
    [query, tests],
  );
  const showSuggestions = suggestOpen && query.trim().length > 0 && suggestions.length > 0;

  const goToTest = React.useCallback(
    (slug: string) => {
      setSuggestOpen(false);
      setActiveSuggestion(-1);
      router.push(`/tests/${slug}`);
    },
    [router],
  );

  React.useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) {
        setSuggestOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  React.useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setCategory(searchParams.get('cat') || '');
  }, [searchParams]);

  const filtered = React.useMemo(() => {
    let list = tests;
    if (category) list = list.filter((t) => t.category_slug === category);
    const trimmed = query.trim();
    if (trimmed) {
      const scored = searchTests(trimmed, list, 200);
      const resultList = scored.map((s) => s.entry);
      if (sort === 'name') return resultList.sort((a, b) => a.name.localeCompare(b.name));
      if (sort === 'price_asc') return resultList.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      if (sort === 'price_desc') return resultList.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
      return resultList;
    }
    const sorted = [...list];
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'price_asc') sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    else if (sort === 'price_desc') sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    else sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [tests, query, category, sort]);

  React.useEffect(() => {
    setVisible(pageSize);
  }, [query, category, sort, pageSize]);

  const shown = filtered.slice(0, visible);
  const hasFilters = Boolean(query.trim() || category);
  const selectedTests = Object.values(selected);

  const toggleTestSelection = (test: SearchIndexEntry) => {
    setSelected((current) => {
      const next = { ...current };
      if (next[test.id]) delete next[test.id];
      else next[test.id] = test;
      return next;
    });
  };

  return (
    <div>
      <div className="rounded-[14px] border border-line bg-white p-4 shadow-soft md:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1" ref={searchWrapRef}>
            <label htmlFor="catalogue-search" className="sr-only">
              Search diagnostic tests
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="catalogue-search"
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSuggestions}
              aria-controls={suggestListId}
              aria-activedescendant={activeSuggestion >= 0 ? `${suggestListId}-opt-${activeSuggestion}` : undefined}
              autoComplete="off"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSuggestOpen(true);
                setActiveSuggestion(-1);
              }}
              onFocus={() => setSuggestOpen(true)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && suggestions.length) {
                  event.preventDefault();
                  setSuggestOpen(true);
                  setActiveSuggestion((i) => (i + 1) % suggestions.length);
                } else if (event.key === 'ArrowUp' && suggestions.length) {
                  event.preventDefault();
                  setActiveSuggestion((i) => (i - 1 + suggestions.length) % suggestions.length);
                } else if (event.key === 'Enter' && activeSuggestion >= 0 && suggestions[activeSuggestion]) {
                  event.preventDefault();
                  goToTest(suggestions[activeSuggestion].entry.slug);
                } else if (event.key === 'Escape') {
                  setSuggestOpen(false);
                  setActiveSuggestion(-1);
                }
              }}
              placeholder={labels.searchPlaceholder}
              className="field-input h-12 pl-10 pr-10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveSuggestion(-1);
                  setSuggestOpen(false);
                  document.getElementById('catalogue-search')?.focus();
                }}
                className="absolute right-3 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-paper-100 hover:text-navy-900"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            {showSuggestions ? (
              <div
                id={suggestListId}
                role="listbox"
                aria-label="Test search suggestions"
                className="absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-[22rem] overflow-y-auto rounded-[14px] border border-line bg-white p-1.5 shadow-lift"
              >
                {suggestions.map(({ entry }, index) => (
                  <button
                    type="button"
                    key={entry.id}
                    id={`${suggestListId}-opt-${index}`}
                    role="option"
                    aria-selected={index === activeSuggestion}
                    onMouseEnter={() => setActiveSuggestion(index)}
                    onClick={() => goToTest(entry.slug)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors ${
                      index === activeSuggestion ? 'bg-orange-50' : 'bg-white hover:bg-paper-50'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[0.9rem] font-bold text-navy-900">{entry.name}</span>
                      <span className="mt-0.5 block truncate text-[0.76rem] font-medium text-muted">
                        {[entry.category_name, entry.code].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-orange-700" aria-hidden="true" />
                  </button>
                ))}
                <div className="mt-1 flex items-center gap-2 rounded-[10px] border-t border-line px-3 py-2 text-[0.74rem] font-semibold text-muted">
                  <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Press Enter to open highlighted test, or keep typing to filter the list below.
                </div>
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted" aria-hidden="true" />
            <label htmlFor="catalogue-sort" className="sr-only">
              {labels.sortBy}
            </label>
            <select
              id="catalogue-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="field-input h-12 w-full lg:w-52"
            >
              <option value="relevance">{labels.recommended}</option>
              <option value="name">{labels.nameAZ}</option>
              <option value="price_asc">{labels.priceLow}</option>
              <option value="price_desc">{labels.priceHigh}</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter tests by category" id="categories">
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => setCategory('')}
            className={`h-10 rounded-[10px] border px-3.5 text-[0.82rem] font-semibold transition-colors ${
              !category ? 'border-teal-700 bg-teal-700 text-white' : 'border-line bg-white text-navy-900 hover:border-teal-600 hover:bg-teal-50'
            }`}
          >
            {labels.allCategories}
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => setCategory(c.slug)}
              className={`inline-flex h-10 items-center gap-2 rounded-[10px] border px-3.5 text-[0.82rem] font-semibold transition-colors ${
                category === c.slug ? 'border-teal-700 bg-teal-700 text-white' : 'border-line bg-white text-navy-900 hover:border-teal-600 hover:bg-teal-50'
              }`}
            >
              <CategoryIcon slug={c.slug} className="h-4 w-4" />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.86rem] font-semibold text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? labels.test : labels.tests} {labels.showing}
          {category ? ` in ${categories.find((c) => c.slug === category)?.name || category}` : ''}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('');
            }}
            className="text-[0.84rem] font-bold text-blue-700 underline underline-offset-4 hover:text-teal-700"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {selectedTests.length > 0 ? (
        <div
          className="mt-4 mb-5 flex flex-col gap-3 rounded-[14px] border border-orange-200 bg-white p-4 shadow-soft"
          role="region"
          aria-label="Selected tests enquiry"
        >
          <div>
            <p className="text-[0.92rem] font-extrabold text-navy-900" role="status">
              {selectedTests.length} {selectedTests.length === 1 ? labels.test : labels.tests} {labels.selected}
            </p>
            <p className="text-[0.8rem] text-muted">The WhatsApp message will list every selected test without prices.</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {selectedTests.map((test) => (
                <li key={test.id} className="flex min-w-0 items-center justify-between gap-2 rounded-[10px] bg-paper-50 pl-3">
                  <span className="min-w-0 break-words text-[0.86rem] font-semibold text-navy-900">{test.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleTestSelection(test)}
                    aria-label={`Remove ${test.name} from enquiry`}
                    className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-orange-50 hover:text-orange-800"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <EnquiryButton
              context={{
                kind: 'tests',
                items: selectedTests.map((test) => ({ name: test.name, category: test.category_name })),
                category: 'Multiple diagnostic tests',
              }}
              label={`${labels.enquire} (${selectedTests.length})`}
              size="sm"
            />
            <button
              type="button"
              onClick={() => setSelected({})}
               className="inline-flex min-h-11 items-center rounded-[10px] border border-line bg-white px-4 text-[0.84rem] font-bold text-navy-900 hover:bg-paper-100"
            >
              {labels.clearSelection}
            </button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-[14px] border border-dashed border-line bg-white p-10 text-center">
          <h2 className="text-[1.1rem] font-extrabold text-navy-900">{labels.noResults}</h2>
          <p className="mx-auto mt-2 max-w-md text-[0.92rem] text-muted">
            Try another test name or one of these popular searches. You can also ask the team directly — they will confirm whether
            the test is available.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {POPULAR_TEST_QUERIES.slice(0, 8).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setCategory('');
                  setQuery(item);
                }}
                className="rounded-full border border-line px-3 py-1.5 text-[0.8rem] font-semibold text-navy-900 hover:border-teal-600 hover:bg-teal-50"
              >
                {item}
              </button>
            ))}
          </div>
          <div className="mt-5 flex justify-center">
            <EnquiryButton context={{ kind: 'general' }} variant="outline" label="Ask for test guidance" />
          </div>
        </div>
      ) : (
        <>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((t) => (
              <li key={t.id} className="flex flex-col rounded-[12px] border border-line bg-white p-5 shadow-soft">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                      <CategoryIcon slug={t.category_slug} className="h-3.5 w-3.5" />
                    </span>
                    {t.category_name || 'Diagnostic test'}
                  </span>
                  {t.code ? <span className="rounded-md bg-paper-100 px-2 py-0.5 font-mono text-[0.72rem] text-muted">{t.code}</span> : null}
                </div>
                <h3 className="mt-2 text-[1.02rem] font-extrabold leading-snug text-navy-900">
                  <Link href={`/tests/${t.slug}`} className="hover:text-blue-700">
                    {t.name}
                  </Link>
                </h3>
                <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-paper-50 px-3 text-[0.82rem] font-bold text-navy-900">
                  <input
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-teal-700"
                    checked={Boolean(selected[t.id])}
                    onChange={() => toggleTestSelection(t)}
                  />
                  {labels.selectForEnquiry}
                </label>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[0.82rem]">
                  <div>
                    <dt className="text-muted">{labels.price}</dt>
                    <dd className="price-num font-extrabold text-navy-900">{formatRupees(t.price, locale) ?? labels.confirm}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{labels.reportTime}</dt>
                    <dd className="font-semibold text-navy-900">{formatTurnaround(turnarounds[String(t.id)]) ?? 'Confirm on enquiry'}</dd>
                  </div>
                </dl>
                {homeCollection[String(t.id)] ? (
                  <p className="mt-2 text-[0.8rem] font-semibold text-green-700">{labels.homeCollectionAvailable}</p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`/tests/${t.slug}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-[0.82rem] font-bold text-navy-900 hover:border-teal-600"
                  >
                    {labels.viewTest} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <EnquiryButton
                    context={{ kind: 'test', name: t.name, category: t.category_name }}
                    size="sm"
                    variant="primary"
                    label="Enquire"
                    showIcon={false}
                  />
                </div>
              </li>
            ))}
          </ul>
          {visible < filtered.length ? (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setVisible((v) => v + pageSize)}
                className="inline-flex h-12 items-center rounded-[10px] border border-line bg-white px-6 text-[0.9rem] font-bold text-navy-900 hover:border-teal-600 hover:bg-teal-50"
              >
                Show more tests
              </button>
            </div>
          ) : null}
        </>
      )}

      {selectedTests.length > 0 ? (
        <div
          className="sticky bottom-[calc(4.75rem_+_env(safe-area-inset-bottom))] z-30 mt-6 md:bottom-6 print:hidden"
          role="region"
          aria-label="Selected tests quick enquiry bar"
        >
          <div className="flex items-center gap-2 rounded-[16px] border border-orange-200 bg-white/95 p-2 shadow-[0_18px_44px_-14px_rgba(11,28,63,0.45)] backdrop-blur-md sm:gap-3 sm:p-2.5 sm:pl-4">
            <div className="min-w-0 flex-1" aria-hidden="true">
              <p className="text-[0.8rem] font-extrabold leading-tight text-navy-900">
                {selectedTests.length} {selectedTests.length === 1 ? labels.test : labels.tests} {labels.selected}
              </p>
              <p
                className="mt-0.5 truncate text-[0.74rem] font-semibold text-muted"
                title={selectedTests.map((test) => test.name).join(', ')}
              >
                {selectedTests.map((test) => test.name).join(', ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected({})}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-line bg-white text-navy-900 transition-colors hover:bg-paper-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
              aria-label={labels.clearSelection}
              title={labels.clearSelection}
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <EnquiryButton
              context={{
                kind: 'tests',
                items: selectedTests.map((test) => ({ name: test.name, category: test.category_name })),
                category: 'Multiple diagnostic tests',
              }}
              label={`${labels.enquire} (${selectedTests.length})`}
              size="md"
              className="shrink-0 whitespace-nowrap px-3.5 sm:px-5"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
