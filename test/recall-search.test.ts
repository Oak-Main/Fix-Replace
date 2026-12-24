import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../app/api/calculate/route.js';
import { calculateDecision } from '../src/core/decision.js';
import { lookupRecalls, matchNotices, NO_NOTICE_NOTE, searchRecalls } from '../src/recalls/cpsc.js';
import notices from './fixtures/cpsc-notices.json';

const API = 'https://api.test/Recall';
const titles = (m: { title?: string }[]) => m.map((x) => x.title);
const answer = (body: unknown) => new Response(JSON.stringify(body));

afterEach(() => vi.unstubAllGlobals());

// Real CPSC notices, read from the federal API on 2026-12-24.
describe('matching notices to a brand and model', () => {
  it('finds the notice that prints the model, with or without its suffix', () => {
    for (const model of ['NE58K9430SS/AA', 'NE58K9430SS', 'ne58k9430ss', 'NE63T8111SSAA01']) {
      const [first] = matchNotices(notices, 'range_electric', 'Samsung', model);
      expect(first?.title, model).toMatch(/Samsung Recalls Slide-In Electric Ranges/);
      expect(first?.namesModel, model).toBe(true);
    }
  });

  it('works from a model number alone', () => {
    expect(matchNotices(notices, 'range_electric', undefined, 'NE58K9430SS')).toHaveLength(1);
    expect(matchNotices(notices, 'range_electric', undefined, 'ZZ99Q1234')).toHaveLength(0);
  });

  it('lists brand notices without claiming the model', () => {
    const found = matchNotices(notices, 'range_electric', 'Samsung', 'ZZ99Q1234');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((m) => m.namesModel === false)).toBe(true);
  });

  it('matches short brand names as whole words and keeps other appliances out', () => {
    const ge = titles(matchNotices(notices, 'washer_frontload', 'GE'));
    expect(ge.length).toBeGreaterThan(0);
    expect(ge.every((t) => /^GE\b.*Washers/.test(t!))).toBe(true);
    expect(titles(matchNotices(notices, 'range_gas', 'Samsung')).join()).not.toMatch(/Microwave/);
    expect(matchNotices(notices, 'refrigerator_freestanding', 'Justforjoyful')).toHaveLength(0);
    expect(matchNotices(notices, 'dryer', 'Sonew')).toHaveLength(0);
    expect(matchNotices(notices, 'washer_topload', 'Forney')).toHaveLength(0);
  });

  it('treats typed punctuation as text', () => {
    expect(matchNotices(notices, 'dishwasher', '.*')).toHaveLength(0);
    expect(matchNotices(notices, 'dishwasher', 'G(E')).toHaveLength(0);
  });
});

describe('searching', () => {
  it('never sends the brand or model to CPSC', async () => {
    const fetchMock = vi.fn(async (_url: string) => answer(notices));
    vi.stubGlobal('fetch', fetchMock);
    const r = await searchRecalls(API, { category: 'range_electric', brand: 'Samsung', model: 'NE58K9430SS' });
    expect(r.status).toBe('possible');
    expect(r.matches.length).toBeLessThanOrEqual(5);
    expect(fetchMock.mock.calls.map(([u]) => u).join(' ')).not.toMatch(/samsung|NE58/i);
  });

  it('a miss is not an all-clear, and a failed request is not a miss', async () => {
    vi.stubGlobal('fetch', async () => answer([]));
    const miss = await searchRecalls(API, { category: 'dryer', brand: 'Miele' });
    expect(miss).toMatchObject({ status: 'no_match', note: NO_NOTICE_NOTE });
    let n = 0;
    vi.stubGlobal('fetch', async () => {
      if (n++ === 0) throw new Error('timeout');
      return answer([]);
    });
    expect((await searchRecalls(API, { category: 'range_gas', brand: 'Miele' })).status).toBe('unavailable');
  });

  it('a barcode match wins over the text search', async () => {
    vi.stubGlobal('fetch', async (url: string) => answer(/UPC=/.test(url) ? [notices[0]] : notices));
    const r = await lookupRecalls(API, { category: 'range_electric', upc: '012345678905', brand: 'LG' });
    expect(r.status).toBe('active');
    expect(r.matches).toHaveLength(1);
  });

  it('a brand or model match does not change the verdict', async () => {
    vi.stubGlobal('fetch', async () => answer(notices));
    const input = { category: 'range_electric' as const, brandTier: 'mid' as const, ageYears: 20, repairQuote: 390 };
    const plain = await calculateDecision(input);
    const checked = await calculateDecision(
      { ...input, brand: 'Samsung', model: 'NE58K9430SS' },
      { recallLookup: (q) => lookupRecalls(API, q) },
    );
    expect(checked.recall.status).toBe('possible');
    expect(checked.verdict).toBe(plain.verdict);
    expect(checked.verdictHeadline).toBe(plain.verdictHeadline);
  });

  it('the API accepts a brand and reports not_checked without one', async () => {
    vi.stubGlobal('fetch', async () => answer(notices));
    const call = async (extra: object) => {
      const body = JSON.stringify({ category: 'range_electric', quote: 200, age: 5, ...extra });
      return (await POST(new Request('http://t/api/calculate', { method: 'POST', body }))).json();
    };
    expect((await call({ brand: 'Samsung' })).recall.status).toBe('possible');
    expect((await call({ brand: ' ', model: '-' })).recall.status).toBe('not_checked');
    expect((await call({ brand: { $ne: 1 } })).recall.status).toBe('not_checked');
  });
});
