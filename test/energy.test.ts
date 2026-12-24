import { describe, it, expect } from 'vitest';
import { computeEnergy } from '../src/core/energy.js';

/** Made before every dated federal standard in the table. */
const OLD = 1995;

describe('computeEnergy — localized energy sub-model', () => {
  it('a high-rate state (NY) yields higher annual costs and savings than a low-rate state (WA)', () => {
    const ny = computeEnergy('refrigerator_freestanding', 'electric', { state: 'NY' }, true, OLD);
    const wa = computeEnergy('refrigerator_freestanding', 'electric', { state: 'WA' }, true, OLD);
    expect(ny.annualOldCost).toBeGreaterThan(wa.annualOldCost);
    expect(ny.annualNewCost).toBeGreaterThan(wa.annualNewCost);
    expect(ny.annualSavings).toBeGreaterThan(wa.annualSavings);
  });

  it('pins the anchored NY electricity rate (EIA, January to October 2026)', () => {
    const ny = computeEnergy('refrigerator_freestanding', 'electric', { state: 'NY' }, true, OLD);
    expect(ny.electricityRate).toBeCloseTo(0.2912, 4);
    // 1993 federal limit 16.5 x 30 + 367 = 862 kWh; new is 10% under 582.5.
    expect(ny.annualOldCost).toBeCloseTo(862 * 0.2912, 4);
    expect(ny.annualNewCost).toBeCloseTo(582.5 * 0.9 * 0.2912, 4);
    expect(ny.localized).toBe(true);
  });

  it('savings = old cost - new cost', () => {
    const r = computeEnergy('dishwasher', 'electric', { state: 'CA' }, true, OLD);
    expect(r.annualSavings).toBeCloseTo(r.annualOldCost - r.annualNewCost, 6);
  });

  it('an ENERGY STAR replacement saves at least as much as a non-ENERGY-STAR one', () => {
    const es = computeEnergy('refrigerator_freestanding', 'electric', { state: 'NY' }, true, OLD);
    const nonEs = computeEnergy('refrigerator_freestanding', 'electric', { state: 'NY' }, false, OLD);
    expect(es.annualSavings).toBeGreaterThanOrEqual(nonEs.annualSavings);
    // A non-ENERGY-STAR replacement only meets today's federal limit.
    expect(nonEs.annualNewCost).toBeCloseTo(582.5 * 0.2912, 4);
    // Both still beat running the old unit.
    expect(nonEs.annualNewCost).toBeLessThan(nonEs.annualOldCost);
  });

  it('gas vs electric fuel selects the right energy profile', () => {
    // range_gas is fuel-dependent: gas fuel burns therms; electric fuel does not.
    const gas = computeEnergy('range_gas', 'gas', { state: 'NY' }, true, OLD);
    const electric = computeEnergy('range_gas', 'electric', { state: 'NY' }, true, OLD);
    // Gas profile reports a non-zero gas rate; the electric profile reports 0.
    expect(gas.gasRate).toBeGreaterThan(0);
    expect(electric.gasRate).toBe(0);
    // The two profiles produce different operating costs.
    expect(gas.annualOldCost).not.toBeCloseTo(electric.annualOldCost, 1);
  });

  it('reports gasRate 0 for a purely electric category regardless of fuel arg', () => {
    const r = computeEnergy('refrigerator_freestanding', 'electric', { state: 'NY' }, true, OLD);
    expect(r.gasRate).toBe(0);
  });

  it('a gas water heater uses the gas rate and therms', () => {
    const wh = computeEnergy('water_heater', 'gas', { state: 'NY' }, true, OLD);
    // NY 2025 gas price, $17.60 per thousand cubic feet; old 215 therms, new 185 therms.
    expect(wh.gasRate).toBeCloseTo(17.6 / 10.37, 4);
    expect(wh.annualOldCost).toBeCloseTo(215 * 17.6 / 10.37, 3);
    expect(wh.annualNewCost).toBeCloseTo(185 * 17.6 / 10.37, 3);
  });

  it('localized flag is false and national rates used when no state is provided', () => {
    const r = computeEnergy('refrigerator_freestanding', 'electric', undefined, true, OLD);
    expect(r.localized).toBe(false);
    expect(r.electricityRate).toBeCloseTo(0.1822, 4); // NATIONAL_ELECTRIC_RATE
  });

  it('localized flag is false for an unknown state', () => {
    const r = computeEnergy('refrigerator_freestanding', 'electric', { state: 'ZZ' }, true, OLD);
    expect(r.localized).toBe(false);
    expect(r.electricityRate).toBeCloseTo(0.1822, 4);
  });
});
