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
  '* Name:',
  '* Age:',
  '* Gender:',
  '* Location:',
  '* Preferred Appointment Date:',
  '* Home Collection Required:',
  '* Additional Requirements:',
];

test('single test enquiry uses the standard template without price data', () => {
  const message = buildEnquiryMessage(
    { kind: 'test', name: 'CBC', category: 'Hematology' },
    'https://diagnostics.example/tests/cbc',
  );

  assert.match(message, /^Hello, I would like to enquire about the following:/);
  assert.match(message, /Enquiry Details \(Automatically Filled\)/);
  assert.match(message, /\* Test\/Package\/Service Name: CBC/);
  assert.match(message, /\* Service Category: Hematology/);
  assert.match(message, /\* Website Page Link: https:\/\/diagnostics\.example\/tests\/cbc/);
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

  assert.match(message, /\* Test\/Package\/Service Name: Cancer Package/);
  assert.match(message, /\* Included Tests: PSA; CA-125/);
  assert.match(message, /\* Website Page Link: https:\/\/diagnostics\.example\/packages\/cancer/);
  assert.doesNotMatch(message, /₹|Listed Price:/);
});

test('multiple selected tests are aggregated without prices', () => {
  const message = buildEnquiryMessage(
    {
      kind: 'tests',
      category: 'Multiple tests',
      items: [{ name: 'CBC' }, { name: 'TSH' }],
    },
    'https://diagnostics.example/tests',
  );

  assert.match(message, /\* Test\/Package\/Service Name: Multiple selected diagnostic tests \(2\)/);
  assert.match(message, /\* Included Tests: CBC; TSH/);
  assert.match(message, /\* Service Category: Multiple tests/);
  assert.doesNotMatch(message, /₹|Listed Price:/);
});

test('service enquiries include the current page link and patient fields', () => {
  const message = buildEnquiryMessage(
    { kind: 'insurance', label: 'Health insurance' },
    'https://diagnostics.example/insurance',
  );

  assert.match(message, /\* Test\/Package\/Service Name: Health insurance/);
  assert.match(message, /\* Service Category: Insurance & assistance/);
  assert.match(message, /\* Website Page Link: https:\/\/diagnostics\.example\/insurance/);
  assert.match(message, /Please share availability and further details\./);
});
