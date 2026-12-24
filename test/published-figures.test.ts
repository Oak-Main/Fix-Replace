import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import sitemap from '../app/sitemap.js';
import { calculateDecision } from '../src/core/decision.js';
import { computeNpc } from '../src/core/npc.js';
import { APPLIANCES } from '../src/data/appliances.js';
import {
  NATIONAL_ELECTRIC_CENTS,
  NATIONAL_ELECTRIC_LABEL,
  NATIONAL_ELECTRIC_RATE,
  STATE_ELECTRIC_CENTS,
  STATE_GAS_PER_MCF,
  resolveEnergyRates,
  stateElectricLabel,
} from '../src/data/energyRates.js';
import { resolveLabor } from '../src/data/laborRates.js';
import { HORIZON_LABEL, HORIZON_MAX_YEARS, HORIZON_MIN_YEARS } from '../src/data/published.js';
import type { ApplianceCategory, BrandTier } from '../src/core/types.js';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|md)$/.test(name) ? [path] : [];
  });
}
const published = [...['app', 'components', 'lib', 'public'].flatMap(files), 'aeo.config.json', 'public/llms.txt'];

describe('pages say what the calculator does', () => {
  it('every electricity price in the copy is a price the calculator uses', () => {
    const allowed = new Set(
      [NATIONAL_ELECTRIC_CENTS, ...Object.values(STATE_ELECTRIC_CENTS)].map((c) => c.toFixed(2)),
    );
    const wrong = published.flatMap((path) =>
      [...readFileSync(path, 'utf8').matchAll(/([\d.]+)\s*¢\s*\/\s*kWh/g)]
        .filter((m) => !allowed.has(m[1]))
        .map((m) => `${path}: ${m[0]}`),
    );
    expect(wrong).toEqual([]);
    expect(readFileSync('aeo.config.json', 'utf8')).toContain(`"value": "${NATIONAL_ELECTRIC_LABEL}"`);
  });

  it('no page names a fixed comparison period or a source we do not use', () => {
    const banned = /\b(10|ten)[- ]year (horizon|net|cost|repair|period)|NAHB|CUUR0000SEHG|\bRECS\b/i;
    expect(published.filter((path) => banned.test(readFileSync(path, 'utf8')))).toEqual([]);
  });

  it('the printed comparison period covers what every appliance and tier runs over', () => {
    const horizons = (Object.keys(APPLIANCES) as ApplianceCategory[]).flatMap((category) =>
      (['budget', 'mid', 'premium'] as BrandTier[]).map(
        (tier) =>
          computeNpc({
            category,
            tier,
            expectedRepairCost: 100,
            annualOldEnergy: 0,
            annualNewEnergy: 0,
            newUnitPrice: 500,
            ancillary: { install: 0, delivery: 0, disposal: 0, salvage: 0 },
            discountRate: 0.05,
            oldRemainingYears: 3,
          }).horizonYears,
      ),
    );
    expect(Math.min(...horizons)).toBe(HORIZON_MIN_YEARS);
    expect(Math.max(...horizons)).toBe(HORIZON_MAX_YEARS);
    expect(HORIZON_LABEL).toBe('6.5 to 22.5 years');
  });

  it('labels are the rates themselves', () => {
    expect(NATIONAL_ELECTRIC_LABEL).toBe(`${(NATIONAL_ELECTRIC_RATE * 100).toFixed(2)} ¢/kWh`);
    expect(stateElectricLabel('CA')).toBe(
      `${(resolveEnergyRates({ state: 'CA' }).electricRate * 100).toFixed(2)} ¢/kWh`,
    );
    expect(() => stateElectricLabel('ZZ')).toThrow();
  });
});

describe('every state has its own prices and every ZIP finds its state', () => {
  it('covers the 50 states and D.C. for both fuels', () => {
    expect(Object.keys(STATE_ELECTRIC_CENTS)).toHaveLength(51);
    expect(Object.keys(STATE_GAS_PER_MCF).sort()).toEqual(Object.keys(STATE_ELECTRIC_CENTS).sort());
  });

  it.each([
    ['95112', 'CA', null], // San Jose: the audit's example
    ['44114', 'OH', null],
    ['99501', 'AK', null],
    ['96813', 'HI', null],
    ['05401', 'VT', null],
    ['82001', 'WY', null],
    ['60601', 'IL', 'chicago'],
    ['07102', 'NJ', 'new-york'],
    ['22201', 'VA', 'washington-dc'],
    ['20001', 'DC', 'washington-dc'],
    ['06390', 'NY', null], // Fishers Island sits in a Connecticut prefix
  ])('%s is in %s', async (zip, state, metro) => {
    expect(resolveLabor({ zip })).toMatchObject({ state, metro });
    const r = await calculateDecision({
      category: 'refrigerator_freestanding', brandTier: 'mid', ageYears: 8, repairQuote: 300, location: { zip },
    });
    expect(r.energy.state).toBe(state);
    expect(r.energy.electricityRate).toBeCloseTo(STATE_ELECTRIC_CENTS[state] / 100, 6);
  });

  it('says when labor still uses the national wage', async () => {
    const r = await calculateDecision({
      category: 'dryer', brandTier: 'mid', ageYears: 8, repairQuote: 200, location: { zip: '95112' },
    });
    expect(r.confidence.factors.join(' ')).toMatch(/no wage figure for your area/);
  });

  it('uses national figures where EIA prints none', () => {
    expect(resolveLabor({ zip: '00901' }).state).toBeNull(); // San Juan, Puerto Rico
  });
});

describe('sitemap dates', () => {
  it('are fixed dates, not the time of the release', () => {
    const entries = sitemap();
    expect(entries.length).toBeGreaterThan(40);
    for (const e of entries) expect(e.lastModified, e.url).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
