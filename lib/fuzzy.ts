import type { SearchIndexEntry } from '@/lib/catalogue';

/**
 * Lightweight typo-tolerant test search. Runs entirely in the browser —
 * no medical query is ever sent to an external service.
 */

export const SYNONYMS: Record<string, string> = {
  cbc: 'complete blood count haemogram',
  hb: 'hemoglobin haemoglobin',
  wbc: 'leukocyte white blood cell count',
  tft: 'thyroid function',
  thyroid: 'thyroid tsh t3 t4',
  tsh: 'thyroid stimulating hormone',
  lft: 'liver function',
  kft: 'kidney function renal',
  rft: 'renal function kidney',
  hba1c: 'glycated haemoglobin glycated hemoglobin diabetes',
  'vit d': 'vitamin d',
  'vitamin d': 'vitamin d 25 hydroxy',
  psa: 'prostate specific antigen prostate',
  'ca-125': 'ca 125 cancer antigen ovarian',
  'ca 125': 'ca 125 cancer antigen ovarian',
  'ca-15.3': 'ca 15 3 cancer antigen breast',
  cea: 'carcinoembryonic antigen cancer',
  afp: 'alpha fetoprotein cancer',
  'cancer marker': 'cancer tumour marker tumor marker cea ca psa afp',
  lipid: 'lipid profile cholesterol',
  'liver function': 'liver lft bilirubin sgpt sgot',
  'kidney function': 'kidney renal urea creatinine kft',
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = curr;
  }
  return prev[b.length];
}

function expandQuery(query: string): { raw: string; tokens: string[]; expanded: string[] } {
  const raw = normalize(query);
  const tokens = raw.split(' ').filter(Boolean);
  const expanded = new Set<string>(tokens);
  for (const token of tokens) {
    const syn = SYNONYMS[token];
    if (syn) syn.split(' ').forEach((s) => expanded.add(s));
  }
  const whole = SYNONYMS[raw];
  if (whole) whole.split(' ').forEach((s) => expanded.add(s));
  return { raw, tokens, expanded: Array.from(expanded) };
}

function tokenScore(queryToken: string, target: string): number {
  if (!queryToken || !target) return 0;
  if (target === queryToken) return 100;
  if (target.startsWith(queryToken)) return 80 - Math.min(20, target.length - queryToken.length);
  const parts = target.split(' ');
  for (const part of parts) {
    if (part === queryToken) return 95;
    if (part.startsWith(queryToken)) return 75;
    if (queryToken.length >= 4 && Math.abs(part.length - queryToken.length) <= 2) {
      const dist = levenshtein(queryToken, part, 1);
      if (dist <= 1) return 55;
    }
    if (queryToken.length >= 6 && levenshtein(queryToken, part, 2) <= 2) return 35;
  }
  if (queryToken.length >= 4 && target.includes(queryToken)) return 50;
  return 0;
}

export interface ScoredEntry {
  entry: SearchIndexEntry;
  score: number;
}

export function searchTests(query: string, entries: SearchIndexEntry[], limit = 8): ScoredEntry[] {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];
  const { raw, tokens, expanded } = expandQuery(trimmed);
  const useExpanded = expanded.length ? expanded : tokens;

  const scored: ScoredEntry[] = [];
  for (const entry of entries) {
    const haystack = normalize(
      [entry.name, entry.code || '', entry.category_name || '', ...nameSynonyms(entry.name)].join(' '),
    );
    let total = 0;
    let matchedTokens = 0;

    for (const token of useExpanded) {
      const best = Math.max(tokenScore(token, haystack), entry.code ? tokenScore(token, normalize(entry.code)) : 0);
      if (best > 0) matchedTokens += 1;
      total += best;
    }

    if (matchedTokens === 0) continue;
    // Require all original tokens to match for multi-word queries.
    const originalAllMatch = tokens.every((token) => tokenScore(token, haystack) > 0 || (SYNONYMS[token] && tokenScore(token, haystack) > 0));
    if (tokens.length > 1 && !originalAllMatch) continue;

    let score = total / Math.max(1, useExpanded.length);
    if (normalize(entry.name).startsWith(raw)) score += 40;
    if (normalize(entry.name).includes(raw)) score += 20;
    if (entry.code && normalize(entry.code) === raw) score += 120;
    scored.push({ entry, score });
  }

  return scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name)).slice(0, limit);
}

function nameSynonyms(name: string): string[] {
  const lower = ` ${normalize(name)} `;
  const extra: string[] = [];
  for (const [key, value] of Object.entries(SYNONYMS)) {
    const keyNorm = normalize(key);
    const words = normalize(value).split(' ').filter((w) => w.length > 2);
    if (keyNorm.length > 2 && lower.includes(` ${keyNorm} `)) {
      extra.push(key, value);
      continue;
    }
    // Only expand a synonym when *every* distinctive word of its value appears
    // in the test name (prevents generic words like "function"/"hormone" from
    // pulling unrelated tests into another synonym group).
    if (words.length > 0 && words.every((w) => lower.includes(` ${w} `))) extra.push(key, value);
  }
  return extra;
}
