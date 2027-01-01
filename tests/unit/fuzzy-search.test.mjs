import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { searchTests } from '../../lib/fuzzy.ts';

const snapshot = JSON.parse(await readFile(new URL('../../content/catalogue.snapshot.json', import.meta.url), 'utf8'));
const entries = snapshot.tests.map((t) => ({
  id: t.id,
  slug: t.slug,
  name: t.name,
  code: t.code,
  category_name: t.category_name,
  category_slug: t.category_slug,
  price: t.price,
}));

test('snapshot has verified public catalogue data', () => {
  assert.ok(snapshot.tests.length > 0, 'snapshot should contain tests');
  assert.ok(snapshot.packages.length > 0, 'snapshot should contain packages');
  assert.ok(snapshot.categories.length > 0, 'snapshot should contain categories');
  for (const t of snapshot.tests) {
    assert.ok(t.slug && t.name, 'every test has slug and name');
    assert.ok(!('net_amount' in t) && !('profit_amount' in t) && !('markup_percent' in t), 'internal pricing fields must not leak into snapshot');
  }
});

test('partial, case-insensitive matching finds expected tests', () => {
  for (const [query, expected] of [
    ['thyroid', 'Thyroid'],
    ['THYROID', 'Thyroid'],
    ['Vitamin D', 'Vitamin D'],
    ['vitamin d', 'Vitamin D'],
    ['PSA', 'PSA'],
    ['CA 125', 'CA 125'],
    ['ca-125', 'CA 125'],
    ['HbA1c', 'HbA1c'],
    ['hba1c', 'HbA1c'],
    ['Liver Function', 'Liver'],
    ['Kidney Function', 'Kidney'],
    ['Cancer', 'Cancer'],
  ]) {
    const results = searchTests(query, entries, 8);
    assert.ok(results.length > 0, `query "${query}" should return results`);
    assert.ok(
      results.some((r) => r.entry.name.toLowerCase().includes(expected.toLowerCase())),
      `query "${query}" should match a test containing "${expected}" (got: ${results.map((r) => r.entry.name).join(' | ')})`,
    );
  }
});

test('typo-tolerant matching finds thyroid tests for "thyriod"', () => {
  const results = searchTests('thyriod', entries, 8);
  assert.ok(results.length > 0, 'typo query should still return results');
  assert.ok(results.some((r) => r.entry.name.toLowerCase().includes('thyroid')));
});

test('abbreviation + synonym mapping works (PSA -> prostate)', () => {
  const results = searchTests('prostate', entries, 8);
  assert.ok(results.some((r) => r.entry.name.toLowerCase().includes('psa') || r.entry.name.toLowerCase().includes('prostate')));
});

test('unmatched query returns empty (empty-state handled in UI)', () => {
  const results = searchTests('zzzznotatest', entries, 8);
  assert.equal(results.length, 0);
});

test('search never throws on empty input', () => {
  assert.deepEqual(searchTests('', entries), []);
  assert.deepEqual(searchTests('   ', entries), []);
});
