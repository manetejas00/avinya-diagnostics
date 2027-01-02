import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const sourceUrl = new URL('../../lib/whatsapp.ts', import.meta.url);
const source = readFileSync(sourceUrl, 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: 'CommonJS', target: 'ES2022' },
});

const mod = { exports: {} };
const requireStub = (id) => {
  if (id === '@/content/site') {
    return { SITE: { phoneDigits: '7447441116', phoneTel: 'tel:+917447441116', siteUrl: 'https://diagnostics.example' } };
  }
  throw new Error(`Unexpected import: ${id}`);
};
new Function('exports', 'require', 'module', outputText)(mod.exports, requireStub, mod);
const { buildEnquiryMessage } = mod.exports;

const patientFields = [
  'Name:',
  'Age:',
  'Gender:',
  'Location:',
  'Preferred date:',
  'Home collection needed:',
  'Question:',
];

test('single test enquiry uses the standard template without price data', () => {
  const message = buildEnquiryMessage(
    { kind: 'test', name: 'CBC', category: 'Hematology' },
    'https://diagnostics.example/tests/cbc',
  );

  assert.match(message, /^Hello, I would like to enquire about the following:/);
  assert.match(message, /1\. CBC/);
  assert.match(message, /Patient details \(optional — edit before sending\):/);
  assert.doesNotMatch(message, /Automatically Filled|Service Category|Hematology/);
  assert.match(message, /Page: https:\/\/diagnostics\.example\/tests\/cbc/);
  for (const field of patientFields) assert.match(message, new RegExp(field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(message, /₹|Listed Price:|discount|payment amount/i);
});

test('package enquiry includes every included test', () => {
  const message = buildEnquiryMessage(
    {
      kind: 'package',
      name: 'Cancer Package',
      category: 'Packages',
      includedTests: ['PSA', 'CA-125'],
    },
    'https://diagnostics.example/packages/cancer',
  );

  assert.match(message, /1\. Cancer Package/);
  assert.match(message, /Includes: PSA, CA-125/);
  assert.match(message, /Page: https:\/\/diagnostics\.example\/packages\/cancer/);
  assert.doesNotMatch(message, /₹|Listed Price:/);
});

test('multiple selected tests are aggregated without prices', () => {
  const message = buildEnquiryMessage(
    {
      kind: 'tests',
      category: 'Multiple tests',
       items: [{ name: 'CBC', includedTests: ['Haemoglobin', 'Haemoglobin'], price: 500 }, { name: 'TSH', price: 200 }],
    },
    'https://diagnostics.example/tests',
  );

  assert.match(message, /1\. CBC\n   Includes: Haemoglobin\n2\. TSH/);
  assert.doesNotMatch(message, /Service Category|Multiple tests|500|200|₹|price|GST/i);
});

test('service enquiries include the current page link and patient fields', () => {
  const message = buildEnquiryMessage(
    { kind: 'insurance', label: 'Health insurance' },
    'https://diagnostics.example/insurance',
  );

  assert.match(message, /1\. Health insurance/);
  assert.doesNotMatch(message, /Service Category/);
  assert.match(message, /Page: https:\/\/diagnostics\.example\/insurance/);
  assert.match(message, /Please share availability and further details\./);
});
