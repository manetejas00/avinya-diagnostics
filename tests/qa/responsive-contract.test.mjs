import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');

for (const file of ['AdminUsersPage.jsx', 'AdminTestsPage.jsx']) {
  test(`${file} mobile cards retain a label for every data cell`, () => {
    const source = readFileSync(new URL(`../../src/pages/admin/${file}`, import.meta.url), 'utf8');
    const table = source.split('className="table-wrap mobile-card-table"')[1]?.split('</table>')[0];
    assert.ok(table, 'responsive table exists');
    const rows = table.split('{data.items.map(')[1];
    assert.ok(rows, 'populated rows exist');
    const cells = [...rows.matchAll(/<td\b([^>]*)>/g)];
    assert.ok(cells.length >= 8, 'expected listing fields remain accessible');
    for (const [, attrs] of cells) {
      assert.match(attrs, /\bdata-label="[^"]+"/, `unlabelled mobile cell: ${attrs}`);
    }
    assert.match(source, /role="region" aria-label="[^"]+ table" tabIndex=\{0\}/);
  });
}

test('dashboard wide tables stay in a scrollable container', () => {
  assert.match(css, /\.dashboard-content\s*\{[^}]*min-width:\s*0/s);
  assert.match(css, /\.table-wrap\s*\{[^}]*max-width:\s*100%;[^}]*overflow-x:\s*auto/s);
  assert.match(css, /\.mobile-card-table tbody tr\s*\{[^}]*display:\s*grid/s);
});

test('mobile modal and form controls account for visible viewport and touch input', () => {
  assert.match(css, /\.modal-body\s*\{[^}]*100dvh/s);
  assert.match(css, /@media \(pointer: coarse\)\s*\{[^}]*\.dashboard-content \.input/s);
  assert.match(css, /\.dashboard-content \.filters-row \.search-box\s*\{[^}]*min-width:\s*0/s);
});
