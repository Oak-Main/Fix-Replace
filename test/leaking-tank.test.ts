import { describe, expect, it } from 'vitest';
import { POST } from '../app/api/calculate/route.js';
import { calculateDecision } from '../src/core/decision.js';
import { getCatalog } from '../src/core/catalog.js';
import { getGuideData } from '../lib/page-data.js';
import type { BrandTier, FuelType, RecallResult } from '../src/core/types.js';

const heater = { category: 'water_heater' as const, faultComponent: 'tank_leak' };
const call = async (body: unknown) => {
  const res = await POST(new Request('http://t/api/calculate', { method: 'POST', body: JSON.stringify(body) }));
  return { status: res.status, body: await res.json() };
};

describe('a leaking tank', () => {
  it('is never "Repair it", whatever else is entered', async () => {
    for (const brandTier of ['budget', 'mid', 'premium'] as BrandTier[])
      for (const fuelType of ['gas', 'electric'] as FuelType[])
        for (const ageYears of [0, 1, 6, 12, 30])
          for (const repairQuote of [0, 50, 400, 9000])
            for (const underWarranty of [false, true]) {
              const r = await calculateDecision({ ...heater, brandTier, fuelType, ageYears, repairQuote, underWarranty });
              expect(r.verdict).toBe('replace');
              expect(r.verdictHeadline).not.toMatch(/repair it/i);
              expect(r.gaugePosition).toBe(100);
              expect(r.terminalFault).toBe('tank_leak');
              expect(r.confidence.suppressed).toBe(false);
              expect(r.monetization.affiliateLinks.every((l) => l.kind === 'new_unit')).toBe(true);
            }
  });

  it('sends the reader to the warranty or the recall before the shop', async () => {
    const base = { ...heater, brandTier: 'mid' as const, ageYears: 3, repairQuote: 0 };
    expect((await calculateDecision({ ...base, underWarranty: true })).verdictHeadline).toMatch(/warranty first/);
    const recallLookup = async (): Promise<RecallResult> => ({ status: 'active', matches: [] });
    const recalled = await calculateDecision({ ...base, upc: '012345678905' }, { recallLookup });
    expect(recalled.verdict).toBe('replace');
    expect(recalled.verdictHeadline).toMatch(/recall/i);
  });

  it('gives the shut-off steps for the fuel', async () => {
    const steps = async (fuelType: FuelType) =>
      (await calculateDecision({ ...heater, brandTier: 'mid', ageYears: 9, repairQuote: 0, fuelType })).safety;
    expect((await steps('gas')).messages.join(' ')).toMatch(/smell gas, leave the house/);
    expect((await steps('electric')).messages.join(' ')).toMatch(/breaker/);
    for (const fuel of ['gas', 'electric'] as FuelType[]) {
      expect((await steps(fuel)).messages.join(' ')).toMatch(/cold-water valve/);
      expect((await steps(fuel)).professionalRequired).toBe(true);
    }
  });

  it('needs no quote, but every other fault still does', async () => {
    const leak = await call({ category: 'water_heater', component: 'tank_leak' });
    expect(leak.status).toBe(200);
    expect(leak.body.verdict).toBe('replace');
    expect((await call({ category: 'water_heater', component: 'thermostat' })).status).toBe(400);
    expect((await call({ category: 'dryer', component: 'tank_leak' })).status).toBe(400);
  });

  it('is offered for water heaters only and has no repair price in the guide', () => {
    const offered = getCatalog().categories.filter((c) => c.terminalFaults.length > 0);
    expect(offered.map((c) => c.id)).toEqual(['water_heater']);
    expect(getGuideData('water-heaters')!.failures.some((f) => /tank/i.test(f.name))).toBe(false);
  });
});
