'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Filter, Search, X } from 'lucide-react';
import type { SearchIndexEntry } from '@/lib/catalogue';
import { formatRupees, formatTurnaround } from '@/lib/catalogue';
import { searchTests } from '@/lib/fuzzy';
import { POPULAR_TEST_QUERIES } from '@/content/site';
import { EnquiryButton } from '@/components/site/EnquiryButton';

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

export function CatalogueBrowser({ tests, categories, turnarounds, homeCollection, pageSize = 12 }: CatalogueBrowserProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('cat') || '';

  const [query, setQuery] = React.useState(initialQuery);
  const [category, setCategory] = React.useState(initialCategory);
  const [sort, setSort] = React.useState<SortKey>('relevance');
  const [visible, setVisible] = React.useState(pageSize);
  const [selected, setSelected] = React.useState<Record<number, SearchIndexEntry>>({});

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
          <div className="relative flex-1">
            <label htmlFor="catalogue-search" className="sr-only">
              Search diagnostic tests
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="catalogue-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by test name, code or abbreviation — CBC, TSH, Vitamin D, PSA…"
              className="field-input h-12 pl-10 pr-10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-paper-100 hover:text-navy-900"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted" aria-hidden="true" />
            <label htmlFor="catalogue-sort" className="sr-only">
              Sort tests
            </label>
            <select
              id="catalogue-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="field-input h-12 w-full lg:w-52"
            >
              <option value="relevance">Recommended</option>
              <option value="name">Name (A–Z)</option>
              <option value="price_asc">Price (low to high)</option>
              <option value="price_desc">Price (high to low)</option>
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
            All categories
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => setCategory(c.slug)}
              className={`h-10 rounded-[10px] border px-3.5 text-[0.82rem] font-semibold transition-colors ${
                category === c.slug ? 'border-teal-700 bg-teal-700 text-white' : 'border-line bg-white text-navy-900 hover:border-teal-600 hover:bg-teal-50'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.86rem] font-semibold text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'test' : 'tests'} found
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
          className="sticky bottom-24 z-30 mb-5 flex flex-col gap-3 rounded-[14px] border border-teal-200 bg-white/95 p-4 shadow-lift backdrop-blur md:bottom-5 md:flex-row md:items-center md:justify-between"
          role="region"
          aria-label="Selected tests enquiry"
        >
          <div>
            <p className="text-[0.92rem] font-extrabold text-navy-900">
              {selectedTests.length} {selectedTests.length === 1 ? 'test' : 'tests'} selected
            </p>
            <p className="text-[0.8rem] text-muted">The WhatsApp message will list every selected test without prices.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <EnquiryButton
              context={{
                kind: 'tests',
                items: selectedTests.map((test) => ({ name: test.name, category: test.category_name })),
                category: 'Multiple diagnostic tests',
              }}
              label={`Enquire ${selectedTests.length} selected`}
              size="sm"
            />
            <button
              type="button"
              onClick={() => setSelected({})}
              className="inline-flex h-10 items-center rounded-[10px] border border-line bg-white px-4 text-[0.84rem] font-bold text-navy-900 hover:bg-paper-100"
            >
              Clear selection
            </button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-[14px] border border-dashed border-line bg-white p-10 text-center">
          <h2 className="text-[1.1rem] font-extrabold text-navy-900">No tests match your search</h2>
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
                  <span className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">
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
                  Select for WhatsApp enquiry
                </label>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[0.82rem]">
                  <div>
                    <dt className="text-muted">Price</dt>
                    <dd className="price-num font-extrabold text-navy-900">{formatRupees(t.price) ?? 'Confirm on enquiry'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Report time</dt>
                    <dd className="font-semibold text-navy-900">{formatTurnaround(turnarounds[String(t.id)]) ?? 'Confirm on enquiry'}</dd>
                  </div>
                </dl>
                {homeCollection[String(t.id)] ? (
                  <p className="mt-2 text-[0.8rem] font-semibold text-green-700">Home collection available</p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`/tests/${t.slug}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-white px-3.5 text-[0.82rem] font-bold text-navy-900 hover:border-teal-600"
                  >
                    View test <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <EnquiryButton
                    context={{ kind: 'test', name: t.name, category: t.category_name }}
                    size="sm"
                    variant="link"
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
    </div>
  );
}
