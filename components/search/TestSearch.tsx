'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { searchTests } from '@/lib/fuzzy';
import type { SearchIndexEntry } from '@/lib/catalogue';
import { formatRupees } from '@/lib/catalogue';
import { POPULAR_TEST_QUERIES } from '@/content/site';
import { useLanguage } from '@/components/site/LanguageProvider';
import { localeForLang, RATE_LABELS } from '@/lib/i18n';

interface TestSearchProps {
  tests: SearchIndexEntry[];
  size?: 'hero' | 'compact';
  idPrefix?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
}

/**
 * Accessible test search with instant suggestions (combobox pattern).
 * All matching happens locally in the browser — no medical query leaves the page.
 */
export function TestSearch({ tests, size = 'hero', idPrefix = 'test-search', autoFocus = false, onNavigate }: TestSearchProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const labels = RATE_LABELS[lang];
  const locale = localeForLang(lang);
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const listboxId = `${idPrefix}-listbox`;

  const results = React.useMemo(() => searchTests(query, tests, 8), [query, tests]);
  const showPanel = open && query.trim().length > 0;

  const go = (slug: string) => {
    setOpen(false);
    setActiveIndex(-1);
    onNavigate?.();
    router.push(`/tests/${slug}`);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length) {
        setOpen(true);
        setActiveIndex((i) => (i + 1) % results.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      if (activeIndex >= 0 && results[activeIndex]) {
        event.preventDefault();
        go(results[activeIndex].entry.slug);
      } else if (query.trim()) {
        event.preventDefault();
        setOpen(false);
        onNavigate?.();
        router.push(`/tests?q=${encodeURIComponent(query.trim())}`);
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const isHero = size === 'hero';

  return (
    <div className={cn('relative w-full', isHero ? 'max-w-2xl' : 'max-w-md')}>
      <label htmlFor={`${idPrefix}-input`} className="sr-only">
        Search diagnostic tests by name, code or abbreviation
      </label>
      <div className="relative">
        <Search
          className={cn('pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-teal-700', isHero ? 'h-5 w-5' : 'h-4 w-4')}
          aria-hidden="true"
        />
        <input
          id={`${idPrefix}-input`}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPanel}
          aria-controls={listboxId}
          aria-activedescendant={activeIndex >= 0 && results[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 120);
          }}
          placeholder={isHero ? 'Search tests — try CBC, Thyroid, Vitamin D, PSA, CA-125…' : 'Search tests — CBC, thyroid, vitamin D…'}
          className={cn(
            'field-input w-full border-line bg-white pl-11 pr-11 font-medium text-navy-900 placeholder:text-[#7d8799]',
            isHero ? 'h-14 rounded-[12px] text-[1rem] shadow-soft' : 'h-11 rounded-[10px] text-[0.9rem]',
          )}
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveIndex(-1);
              document.getElementById(`${idPrefix}-input`)?.focus();
            }}
            className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-paper-100 hover:text-navy-900"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showPanel ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-[12px] border border-line bg-white shadow-lift">
          {results.length > 0 ? (
            <ul id={listboxId} role="listbox" aria-label="Test suggestions" className="max-h-[22rem] overflow-y-auto py-1">
              {results.map(({ entry }, index) => (
                <li
                  key={entry.id}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={activeIndex === index}
                >
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => go(entry.slug)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-start justify-between gap-3 px-4 py-2.5 text-left transition-colors',
                      activeIndex === index ? 'bg-teal-50' : 'hover:bg-paper-50',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[0.92rem] font-bold text-navy-900">{entry.name}</span>
                      <span className="mt-0.5 block text-[0.78rem] text-muted">
                        {entry.code ? `${entry.code} · ` : ''}
                        {entry.category_name || 'Diagnostic test'}
                      </span>
                    </span>
                    <span className="price-num w-28 shrink-0 whitespace-normal text-right text-[0.8rem] font-bold leading-relaxed text-teal-700">
                      {formatRupees(entry.price, locale) ?? labels.enquire}
                    </span>
                  </button>
                </li>
              ))}
              <li role="presentation" className="border-t border-line">
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                    router.push(`/tests?q=${encodeURIComponent(query.trim())}`);
                  }}
                  className="flex w-full items-center gap-1.5 px-4 py-2.5 text-left text-[0.84rem] font-bold text-blue-700 hover:bg-blue-50"
                >
                  View all results <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            </ul>
          ) : (
            <div className="p-4">
              <p className="text-[0.9rem] font-bold text-navy-900">No matching tests found</p>
              <p className="mt-1 text-[0.82rem] text-muted">Try one of these popular searches:</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {POPULAR_TEST_QUERIES.slice(0, 6).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setQuery(item);
                      setOpen(true);
                    }}
                    className="rounded-full border border-line px-3 py-1 text-[0.78rem] font-semibold text-navy-900 hover:border-teal-600 hover:bg-teal-50"
                  >
                    {item}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                  router.push('/tests');
                }}
                className="mt-3 inline-flex items-center gap-1.5 text-[0.84rem] font-bold text-blue-700 hover:underline"
              >
                Browse all tests <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function PopularSearchChips({ targetInputId = 'home-search-input' }: { targetInputId?: string }) {
  const pick = (value: string) => {
    const input = document.getElementById(targetInputId) as HTMLInputElement | null;
    if (!input) return;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    input.focus();
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Popular searches">
      <span className="text-[0.8rem] font-semibold text-muted">Popular:</span>
      {POPULAR_TEST_QUERIES.slice(0, 7).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => pick(item)}
          className="rounded-full border border-line bg-white px-3 py-1.5 text-[0.8rem] font-semibold text-navy-900 transition-colors hover:border-teal-600 hover:bg-teal-50"
        >
          {item}
        </button>
      ))}
    </div>
  );
}
