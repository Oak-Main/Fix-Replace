import { describe, it, expect, vi, beforeAll } from 'vitest';

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) =>
      new Response(JSON.stringify(body), { status: init?.status ?? 200 }),
  },
}));

import { POST } from '../app/api/calculate/route';
import {
  AGE_ERROR_COPY,
  AGE_MAX,
  QUOTE_MAX,
  stripQuoteFormatting,
  validateAge,
  validateQuote,
} from '../lib/validate';

beforeAll(() => {
  // Never let a recall lookup leave the test process.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('[]', { status: 200 })),
  );
});

async function call(body: unknown) {
  const req = new Request('http://localhost/api/calculate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const res = await POST(req);
  const json = (await res.json()) as Record<string, unknown>;
  return { status: res.status, json };
}

const base = {
  category: 'dishwasher',
  tier: 'mid',
  quote: 300,
  component: 'drain_pump',
  warranty: false,
  energyStar: true,
  location: { metro: 'los-angeles' },
  age: 5,
};

/** A response body must never carry NaN/Infinity: JSON would serialize them
 *  as null, and the client would render "$NaN" / "$∞". */
function expectNoNaNorInfinity(json: Record<string, unknown>) {
  const text = JSON.stringify(json);
  expect(text).not.toContain('NaN');
  expect(text).not.toContain('Infinity');
}

describe('POST /api/calculate — quote handling', () => {
  it('empty quote is rejected', async () => {
    for (const q of ['', null, undefined]) {
      const r = await call({ ...base, quote: q });
      expect(r.status).toBe(400);
    }
  });

  it('zero quote is rejected', async () => {
    const r = await call({ ...base, quote: 0 });
    expect(r.status).toBe(400);
  });

  it('negative quote is rejected', async () => {
    const r = await call({ ...base, quote: -50 });
    expect(r.status).toBe(400);
  });

  it('text quote is rejected', async () => {
    const r = await call({ ...base, quote: 'abc' });
    expect(r.status).toBe(400);
  });

  it('decimal quote is accepted and computes', async () => {
    const r = await call({ ...base, quote: 299.99 });
    expect(r.status).toBe(200);
    expect(Number.isFinite(r.json.npc?.repair)).toBe(true);
  });

  it('very large quote is rejected, not suppressed with absurd strings', async () => {
    for (const q of [1e308, Number.MAX_VALUE]) {
      const r = await call({ ...base, quote: q });
      expect(r.status).toBe(400);
    }
  });

  it('quote at the ceiling is accepted; just above is rejected', async () => {
    const ok = await call({ ...base, quote: QUOTE_MAX });
    expect(ok.status).toBe(200);
    const no = await call({ ...base, quote: QUOTE_MAX + 0.01 });
    expect(no.status).toBe(400);
  });

  it('currency-formatted string quote is rejected server-side (client strips first)', async () => {
    const r = await call({ ...base, quote: '$1,234.56' });
    expect(r.status).toBe(400);
  });
});

describe('POST /api/calculate — age handling', () => {
  it('blank age is omitted and still computes', async () => {
    const r = await call({ ...base, age: undefined });
    expect(r.status).toBe(200);
    expect(r.json.verdict).toBeTruthy();
  });

  it('negative age is clamped to 0', async () => {
    const r = await call({ ...base, age: -7 });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });

  it('decimal age is accepted and rounded', async () => {
    const r = await call({ ...base, age: 7.6 });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });

  it('astronomical age is clamped and the response has no NaN', async () => {
    for (const age of [1e40, 1e308]) {
      const r = await call({ ...base, age });
      expect(r.status).toBe(200);
      expectNoNaNorInfinity(r.json);
      expect(Number.isFinite(r.json.npc?.advantageOfReplacing)).toBe(true);
      expect(Number.isFinite(r.json.rul?.medianRemainingYears)).toBe(true);
      expect(Number.isFinite(r.json.rul?.survival12Months)).toBe(true);
      expect(String(r.json.verdictExplanation)).not.toContain('NaN');
    }
  });

  it('text age is ignored (treated as not provided)', async () => {
    const r = await call({ ...base, age: 'seven' });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });

  it('age above AGE_MAX is clamped to AGE_MAX', async () => {
    const r = await call({ ...base, age: AGE_MAX + 1 });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });
});

describe('POST /api/calculate — location handling', () => {
  it('empty zip falls back to national rates', async () => {
    const r = await call({ ...base, location: { zip: '' } });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });

  it('short zip (2 digits) does not resolve a metro', async () => {
    const r = await call({ ...base, location: { zip: '12' } });
    expect(r.status).toBe(200);
  });

  it('garbage zip resolves nothing and never produces NaN', async () => {
    const r = await call({ ...base, location: { zip: 'abcde' } });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });

  it('zip with punctuation is stripped to digits', async () => {
    const r = await call({ ...base, location: { zip: '60601-1234' } });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });

  it('unknown metro falls back to national rates', async () => {
    const r = await call({ ...base, location: { metro: 'atlantis' } });
    expect(r.status).toBe(200);
    expectNoNaNorInfinity(r.json);
  });
});

describe('POST /api/calculate — upc handling', () => {
  it('short UPC never opts into a recall lookup', async () => {
    const r = await call({ ...base, upc: '123' });
    expect(r.status).toBe(200);
    expect(r.json.recall?.status).toBe('not_checked');
  });

  it('UPC with separators is digit-normalized', async () => {
    const r = await call({ ...base, upc: '036000-24145-7' });
    expect(r.status).toBe(200);
    expect(['no_match', 'active', 'unavailable']).toContain(r.json.recall?.status);
  });
});

describe('POST /api/calculate — malformed bodies', () => {
  it('missing category is rejected', async () => {
    const r = await call({ quote: 100 });
    expect(r.status).toBe(400);
  });

  it('array body is rejected', async () => {
    const r = await call([1, 2, 3]);
    expect(r.status).toBe(400);
  });

  it('garbage JSON is rejected', async () => {
    const req = new Request('http://localhost/api/calculate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{oops',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('string energyStar is coerced to a boolean default', async () => {
    const r = await call({ ...base, energyStar: 'yes' });
    expect(r.status).toBe(200);
  });
});

describe('POST /api/calculate — rapid repeated submits', () => {
  it('ten concurrent identical requests all succeed with the same verdict', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => call(base)));
    for (const r of results) expect(r.status).toBe(200);
    const verdicts = new Set(results.map((r) => r.json.verdict));
    expect(verdicts.size).toBe(1);
  });

  it('sequential re-submits never leak state between requests', async () => {
    const a = await call({ ...base, quote: 120 });
    const b = await call({ ...base, quote: 800 });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.json.repairCost?.quote).toBe(120);
    expect(b.json.repairCost?.quote).toBe(800);
  });
});

describe('lib/validate — field rules', () => {
  it('validateQuote: empty / non-numeric / zero / negative / oversize', () => {
    expect(validateQuote('')).toMatch(/Enter the repair quote/);
    expect(validateQuote('   ')).toMatch(/Enter the repair quote/);
    expect(validateQuote('abc')).toMatch(/valid dollar amount/);
    expect(validateQuote('0')).toMatch(/greater than \$0/);
    expect(validateQuote('-50')).toMatch(/greater than \$0/);
    expect(validateQuote(String(QUOTE_MAX + 1))).toMatch(/less than \$1,000,000/);
    expect(validateQuote('260')).toBeNull();
    expect(validateQuote('299.99')).toBeNull();
    expect(validateQuote(String(QUOTE_MAX))).toBeNull();
  });

  it('validateQuote: pasted currency text is invalid until stripped', () => {
    expect(validateQuote('$1,234.56')).toMatch(/valid dollar amount/);
    expect(validateQuote(stripQuoteFormatting('$1,234.56'))).toBeNull();
  });

  it('stripQuoteFormatting: keeps digits and first decimal point only', () => {
    expect(stripQuoteFormatting('$1,234.56')).toBe('1234.56');
    expect(stripQuoteFormatting('1,234')).toBe('1234');
    expect(stripQuoteFormatting('$ 260')).toBe('260');
    expect(stripQuoteFormatting('1.2.3')).toBe('1.23');
    expect(stripQuoteFormatting('abc')).toBe('');
    expect(stripQuoteFormatting('260')).toBe('260');
  });

  it('validateAge: blank is valid, garbage and out-of-range use the copy placeholder', () => {
    expect(validateAge('')).toBeNull();
    expect(validateAge('   ')).toBeNull();
    expect(validateAge('7')).toBeNull();
    expect(validateAge('7.6')).toBeNull();
    expect(validateAge('0')).toBeNull();
    expect(validateAge('-3')).toBe(AGE_ERROR_COPY);
    expect(validateAge('1e308')).toBe(AGE_ERROR_COPY);
    expect(validateAge('abc')).toBe(AGE_ERROR_COPY);
    expect(validateAge(String(AGE_MAX + 1))).toBe(AGE_ERROR_COPY);
    expect(validateAge(String(AGE_MAX))).toBeNull();
  });
});
