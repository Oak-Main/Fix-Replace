import type { ApplianceCategory, BrandTier, FuelType } from '../core/types';

/**
 * Per-category reference data: human labels, whether the category's running
 * cost depends on fuel choice, and default new-unit prices by tier. Annual
 * energy use lives in applianceEnergy.ts.
 *
 * New-unit prices are typical US retail (2025–2026) mid-points; users may
 * override them.
 */

export interface ApplianceMeta {
  label: string;
  /** Whether running cost / hazards depend on the fuel selection. */
  fuelDependent: boolean;
  defaultFuel: FuelType;
  /** Default price of a comparable new unit by tier, USD. */
  newPrice: Record<BrandTier, number>;
  /** Removal/disposal weight class, feeds ancillary disposal cost. */
  disposalClass: 'standard' | 'heavy';
}

export const APPLIANCES: Record<ApplianceCategory, ApplianceMeta> = {
  refrigerator_freestanding: {
    label: 'Refrigerator (freestanding)',
    fuelDependent: false,
    defaultFuel: 'electric',
    newPrice: { budget: 700, mid: 1400, premium: 3200 },
    disposalClass: 'heavy',
  },
  refrigerator_builtin: {
    label: 'Refrigerator (built-in)',
    fuelDependent: false,
    defaultFuel: 'electric',
    newPrice: { budget: 4200, mid: 6500, premium: 11000 },
    disposalClass: 'heavy',
  },
  washer_frontload: {
    label: 'Washing machine (front-load)',
    fuelDependent: false,
    defaultFuel: 'electric',
    newPrice: { budget: 700, mid: 1100, premium: 1800 },
    disposalClass: 'standard',
  },
  washer_topload: {
    label: 'Washing machine (top-load)',
    fuelDependent: false,
    defaultFuel: 'electric',
    newPrice: { budget: 550, mid: 900, premium: 1500 },
    disposalClass: 'standard',
  },
  dryer: {
    label: 'Clothes dryer',
    fuelDependent: true,
    defaultFuel: 'electric',
    newPrice: { budget: 550, mid: 900, premium: 1500 },
    disposalClass: 'standard',
  },
  dishwasher: {
    label: 'Dishwasher',
    fuelDependent: false,
    defaultFuel: 'electric',
    newPrice: { budget: 450, mid: 800, premium: 1500 },
    disposalClass: 'standard',
  },
  range_gas: {
    label: 'Range (gas)',
    fuelDependent: true,
    defaultFuel: 'gas',
    newPrice: { budget: 650, mid: 1200, premium: 3500 },
    disposalClass: 'standard',
  },
  range_electric: {
    label: 'Range (electric)',
    fuelDependent: true,
    defaultFuel: 'electric',
    newPrice: { budget: 600, mid: 1100, premium: 3200 },
    disposalClass: 'standard',
  },
  oven: {
    label: 'Wall oven',
    fuelDependent: true,
    defaultFuel: 'electric',
    newPrice: { budget: 900, mid: 1700, premium: 3500 },
    disposalClass: 'standard',
  },
  water_heater: {
    label: 'Water heater',
    fuelDependent: true,
    defaultFuel: 'gas',
    newPrice: { budget: 700, mid: 1300, premium: 2200 },
    disposalClass: 'heavy',
  },
  microwave_otr: {
    label: 'Microwave (over-the-range)',
    fuelDependent: false,
    defaultFuel: 'electric',
    newPrice: { budget: 200, mid: 350, premium: 600 },
    disposalClass: 'standard',
  },
  hvac_central: {
    label: 'Central HVAC',
    fuelDependent: true,
    defaultFuel: 'electric',
    newPrice: { budget: 4500, mid: 7000, premium: 11000 },
    disposalClass: 'heavy',
  },
};

export function getApplianceMeta(category: ApplianceCategory): ApplianceMeta {
  return APPLIANCES[category];
}
