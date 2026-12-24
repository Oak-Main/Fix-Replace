import { describe, it, expect } from 'vitest';
import { calculateDecision } from '../src/core/decision.js';
import { computeEnergy } from '../src/core/energy.js';
import { APPLIANCES } from '../src/data/appliances.js';
import { METROS, NATIONAL_MEAN_WAGE, resolveLabor } from '../src/data/laborRates.js';
import { NO_MATCH_NOTE } from '../src/recalls/cpsc.js';
import { validateAge } from '../lib/validate.js';
import type { ApplianceCategory, FuelType, RecallResult } from '../src/core/types.js';

const asOf = new Date('2026-12-24T00:00:00Z');
const categories = Object.keys(APPLIANCES) as ApplianceCategory[];

describe('energy use follows the age of the unit', () => {
  const base = { category: 'refrigerator_freestanding' as const, location: { metro: 'los-angeles' } };

  // Each of these said "replace" when every fridge was charged 800 kWh a year.
  it.each([
    ['budget', 1, 260],
    ['mid', 3, 600],
    ['mid', 5, 600],
    ['mid', 8, 350],
  ] as const)('%s fridge, %i years, $%i quote is a repair', async (brandTier, ageYears, repairQuote) => {
    const r = await calculateDecision({ ...base, brandTier, ageYears, repairQuote }, { asOf });
    expect(r.verdict).toBe('repair');
    expect(r.energy.annualOldKwh).toBeCloseTo(582.5, 1);
  });

  it('uses the federal limit in force when the unit was made', () => {
    const kwh = (year: number) => computeEnergy(base.category, 'electric', undefined, true, year).annualOldKwh;
    expect(kwh(2024)).toBeCloseTo(582.5, 1);
    expect(kwh(2010)).toBeCloseTo(597, 1);
    expect(kwh(1998)).toBeCloseTo(862, 1);
  });

  it('never charges a newer unit more than an older one, or a replacement more than a new unit', () => {
    for (const category of categories) {
      const builtIn = category === 'refrigerator_builtin'; // moved to its own, higher limit in 2014
      for (const fuel of ['electric', 'gas'] as FuelType[]) {
        let previous = Infinity;
        for (let year = 1990; year <= 2026; year++) {
          const e = computeEnergy(category, fuel, undefined, true, year);
          if (!builtIn) expect(e.annualOldCost, `${category}/${fuel}/${year}`).toBeLessThanOrEqual(previous + 1e-9);
          expect(e.annualSavings, `${category}/${fuel}/${year}`).toBeGreaterThanOrEqual(-1e-9);
          previous = e.annualOldCost;
        }
      }
    }
  });
});

describe('recall and warranty lead the verdict even when the quote is implausible', () => {
  const recalled = async (): Promise<RecallResult> => ({
    status: 'active',
    matches: [{ recallNumber: '22143', recallDate: '2022-01-01', company: 'Maker', productType: 'Refrigerators', hazard: 'Choking' }],
  });
  const input = { category: 'refrigerator_freestanding' as const, brandTier: 'mid' as const, ageYears: 5 };

  it('a matched recall with a very high quote', async () => {
    const r = await calculateDecision(
      { ...input, faultComponent: 'evaporator_fan_motor', repairQuote: 1100, upc: '012505647147' },
      { asOf, recallLookup: recalled },
    );
    expect(r.confidence.suppressed).toBe(true);
    expect(r.verdict).toBe('repair');
    expect(r.verdictHeadline).toMatch(/recall/i);
  });

  it('a warranty with a very high quote', async () => {
    const r = await calculateDecision({ ...input, ageYears: 2, repairQuote: 9000, underWarranty: true }, { asOf });
    expect(r.confidence.suppressed).toBe(true);
    expect(r.verdictHeadline).toMatch(/covered/i);
  });

  it('an unlisted barcode is never worded as an all-clear', () => {
    expect(NO_MATCH_NOTE).toMatch(/does not mean/);
    expect(NO_MATCH_NOTE).toMatch(/model/);
  });
});

describe('BLS wages, May 2025 release', () => {
  // Second copy of the published figures, keyed by metro area code, so a stray
  // edit to laborRates.ts fails here.
  const PUBLISHED: Record<string, number> = {
    '31080': 29.51, '41860': 31.9, '41740': 25.67, '35620': 32.1, '14460': 34.88, '16980': 28.92,
    '33460': 32.57, '33100': 27.14, '42660': 27.98, '19100': 25.34, '26420': 25.71, '12060': 27.19,
    '19740': 30.21, '38060': 24.66, '37980': 28.35, '47900': 34.38, '19820': 26.49, '38900': 28.07,
    '29820': 25.07, '34980': 26.96, '16740': 26.55, '12420': 23.67,
  };

  it('every metro matches the published mean', () => {
    expect(NATIONAL_MEAN_WAGE).toBe(26.94);
    expect(METROS).toHaveLength(22);
    for (const m of METROS) expect(m.meanHourlyWage, m.name).toBe(PUBLISHED[m.cbsa]);
  });

  it('a bare state uses the national wage instead of an estimate', () => {
    expect(resolveLabor({ state: 'CA' })).toMatchObject({ multiplier: 1, state: 'CA' });
  });
});

it('the age error is a finished sentence', () => {
  expect(validateAge('200')).toBe('Enter an age from 0 to 150 years, or leave it blank.');
});
