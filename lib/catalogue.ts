import snapshot from '@/content/catalogue.snapshot.json';

export interface CatalogueCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface CatalogueTest {
  id: number;
  slug: string;
  code: string | null;
  name: string;
  category_name: string | null;
  category_slug: string | null;
  description: string | null;
  what_it_does: string | null;
  why_it_is_done: string | null;
  how_it_is_done: string | null;
  sample_type: string | null;
  sample_requirements: string | null;
  preparation_instructions: string | null;
  report_turnaround_hours: number | null;
  selling_amount: number | null;
  price: number | null;
  standard_amount: number | null;
  discount_amount: number | null;
  discount_percent: number | null;
  discount_available: boolean;
  home_collection_available: boolean;
  is_popular: boolean;
}

export interface CataloguePackage {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  price: number | null;
  report_turnaround_hours: number | null;
  home_collection_available: boolean;
  is_popular: boolean;
  tests: { id: number | null; name: string }[];
}

export interface CatalogueSnapshot {
  generatedAt: string | null;
  source?: string;
  categories: CatalogueCategory[];
  tests: CatalogueTest[];
  packages: CataloguePackage[];
}

export const CATALOGUE: CatalogueSnapshot = snapshot as unknown as CatalogueSnapshot;

export function allTests(): CatalogueTest[] {
  return CATALOGUE.tests ?? [];
}

export function allPackages(): CataloguePackage[] {
  return CATALOGUE.packages ?? [];
}

export function allCategories(): CatalogueCategory[] {
  return CATALOGUE.categories ?? [];
}

export function getTestBySlug(slugOrId: string): CatalogueTest | undefined {
  const needle = decodeURIComponent(slugOrId || '').trim().toLowerCase();
  if (!needle) return undefined;
  return allTests().find(
    (t) =>
      t.slug === needle ||
      String(t.id) === needle ||
      (t.code ? t.code.toLowerCase() === needle : false),
  );
}

export function getPackageBySlug(slugOrId: string): CataloguePackage | undefined {
  const needle = decodeURIComponent(slugOrId || '').trim().toLowerCase();
  if (!needle) return undefined;
  return allPackages().find((p) => p.slug === needle || String(p.id) === needle);
}

export function formatRupees(value: number | null | undefined): string | null {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null;
  const num = Number(value);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(num) ? 0 : 2, maximumFractionDigits: 2 })} + GST, if applicable`;
}

export function formatTurnaround(hours: number | null | undefined): string | null {
  if (!hours) return null;
  if (hours < 24) return `About ${hours} hours`;
  const days = Math.round((hours / 24) * 10) / 10;
  return days === 1 ? 'About 1 day' : `About ${days} days`;
}

/** Lightweight search index entry passed to client components. */
export interface SearchIndexEntry {
  id: number;
  slug: string;
  name: string;
  code: string | null;
  category_name: string | null;
  category_slug: string | null;
  price: number | null;
}

export function searchIndex(): SearchIndexEntry[] {
  return allTests().map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    code: t.code,
    category_name: t.category_name,
    category_slug: t.category_slug,
    price: t.price,
  }));
}

const POPULAR_KEYWORDS = [
  'complete blood count',
  'cbc',
  'thyroid',
  'vitamin d',
  'psa',
  'ca-125',
  'ca 125',
  'hba1c',
  'glycated',
  'liver',
  'kidney',
  'lipid',
  'cancer',
  'cea',
  'afp',
  'ferritin',
  'iron',
];

/** Popular tests: uses verified `is_popular` flags first, then name keyword matches. */
export function popularTests(limit = 8): CatalogueTest[] {
  const tests = allTests();
  const flagged = tests.filter((t) => t.is_popular);
  if (flagged.length >= limit) return flagged.slice(0, limit);
  const rest = tests.filter(
    (t) => !t.is_popular && POPULAR_KEYWORDS.some((k) => t.name.toLowerCase().includes(k)),
  );
  return [...flagged, ...rest].slice(0, limit);
}
