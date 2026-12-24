import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mustAskFirst, track, visitorCountry } from '../lib/analytics.js';
import { buildMonetization } from '../src/core/monetization.js';

afterEach(() => vi.unstubAllGlobals());

describe('who is asked before analytics loads', () => {
  it('asks in Europe, the UK, Switzerland and when the country is unknown', () => {
    for (const c of ['DE', 'FR', 'IE', 'GB', 'CH', 'NO', 'IS', 'LI', 'XX', 'T1', '', null, undefined])
      expect(mustAskFirst(c), String(c)).toBe(true);
    for (const c of ['US', 'CA', 'AU', 'JP']) expect(mustAskFirst(c), c).toBe(false);
  });

  it('reads the country from Cloudflare and asks when it cannot', async () => {
    vi.stubGlobal('fetch', async () => new Response('fl=1\nloc=US\ntls=x\n'));
    expect(await visitorCountry()).toBe('US');
    vi.stubGlobal('fetch', async () => new Response('nope', { status: 404 }));
    expect(await visitorCountry()).toBeNull();
    vi.stubGlobal('fetch', async () => {
      throw new Error('offline');
    });
    expect(await visitorCountry()).toBeNull();
  });

  it('nothing loads Google Analytics outside that check', () => {
    expect(readFileSync('app/layout.tsx', 'utf8')).not.toMatch(/googletagmanager|gtag/);
  });

  it('sends nothing before analytics runs', () => {
    vi.stubGlobal('window', {});
    expect(() => track('verdict_completed', { verdict: 'repair' })).not.toThrow();
    const gtag = vi.fn();
    vi.stubGlobal('window', { gtag });
    track('verdict_completed', { verdict: 'repair' });
    expect(gtag).toHaveBeenCalledWith('event', 'verdict_completed', { verdict: 'repair' });
  });
});

it('shop links claim no commission while none is tracked', () => {
  const m = buildMonetization({
    verdict: 'replace', category: 'dryer', tier: 'mid', faultComponent: null,
    safety: { professionalRequired: false, diySuppressed: false, hazards: [], messages: [] },
  });
  expect(m.affiliateLinks.every((l) => !/tag=|affiliate|clickid|utm_/i.test(l.url))).toBe(true);
  expect(m.disclosure).toMatch(/none of them pays us today/i);
});
