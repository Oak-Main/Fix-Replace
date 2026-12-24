import type { ApplianceCategory, FuelType } from '../core/types';
import { APPLIANCES } from './appliances';

/**
 * Annual energy use by appliance and date of manufacture.
 *
 * An existing unit is charged the energy use of the federal efficiency standard
 * in force when it was made, so a two-year-old refrigerator is never priced as
 * if it were a 1990s one. Standards are maximums: most units use a little less,
 * and our figures describe one common size, not the visitor's exact model.
 *
 * Sources (read 2026-12-24):
 *   Federal standards by manufacture date: 10 CFR 430.32
 *     https://www.law.cornell.edu/cfr/text/10/430.32
 *     2001 refrigerator, 2010 dishwasher, 2004/2015 water heater and pre-2015 AC limits: 2013 edition
 *     https://www.govinfo.gov/content/pkg/CFR-2013-title10-vol3/pdf/CFR-2013-title10-vol3-sec430-32.pdf
 *   1993 refrigerator limits: 62 FR 23102 (April 28, 1997)
 *     https://govinfo.gov/content/pkg/FR-1997-04-28/html/97-10888.htm
 *   Dryer use, 283 cycles a year at 8.45 lb: 76 FR 972 (January 6, 2011)
 *     https://www.govinfo.gov/content/pkg/FR-2011-01-06/html/2010-32118.htm
 *   ENERGY STAR criteria: refrigerators 10% below the federal limit; dryers
 *     3.93 (electric) and 3.48 (gas) lb/kWh; dishwashers 240 kWh; central air
 *     15.2 SEER2; furnaces 95% AFUE (South). https://www.energystar.gov/products
 *
 * Figures marked "estimate" have no federal annual limit to anchor them.
 */

export interface AnnualUse {
  kwh: number;
  therms: number;
}

interface Vintage extends AnnualUse {
  /** Decimal year from which units were made to this standard. */
  from: number;
  basis: string;
}

interface UseTable {
  /** Newest first. The last entry covers everything older. */
  vintages: Vintage[];
  /** A new unit that only meets today's federal minimum. */
  newStandard: AnnualUse;
  /** A new ENERGY STAR unit. */
  newEnergyStar: AnnualUse;
}

const KWH_PER_THERM = 29.3;

/* ---- Refrigerators: bottom-freezer class, 30 cu ft adjusted volume --------- */

const FRIDGE_AV = 30;
const FRIDGE_2014 = 8.85 * FRIDGE_AV + 317.0;
const FRIDGE_2001 = 4.6 * FRIDGE_AV + 459.0;
const FRIDGE_1993 = 16.5 * FRIDGE_AV + 367;
const BUILTIN_2014 = 9.4 * FRIDGE_AV + 336.9;

function fridge(current: number): UseTable {
  return {
    vintages: [
      { from: 2014.7, kwh: current, therms: 0, basis: 'federal limit for refrigerators made since September 2014' },
      { from: 2001.5, kwh: FRIDGE_2001, therms: 0, basis: 'federal limit for refrigerators made from July 2001 to September 2014' },
      { from: -Infinity, kwh: FRIDGE_1993, therms: 0, basis: 'federal limit for refrigerators made before July 2001' },
    ],
    newStandard: { kwh: current, therms: 0 },
    newEnergyStar: { kwh: current * 0.9, therms: 0 },
  };
}

/* ---- Dryers: pounds dried per year divided by the energy factor ------------ */

const DRYER_LB_PER_YEAR = 283 * 8.45;

function gasDryer(energyFactor: number): AnnualUse {
  // Motor and controls use a little electricity (estimate); gas supplies the rest.
  const kwh = 60;
  return { kwh, therms: (DRYER_LB_PER_YEAR / energyFactor - kwh) / KWH_PER_THERM };
}

const DRYER_NEW_BASIS = 'federal limit for dryers made since January 2015';
const DRYER_OLD_BASIS = 'federal limit for dryers made before January 2015';

/* ---- Central air: a fixed cooling load divided by the efficiency rating ---- */

/** SEER ratings before 2023 convert to today's SEER2 scale at about 0.95. */
const SEER_TO_SEER2 = 0.95;
const COOLING_LOAD = 2450 * 15.2; // estimate: a 15.2 SEER2 unit using 2,450 kWh
const COOLING_LOAD_GAS_HOME = 1100 * 15.2; // estimate, same method
const HEATING_LOAD_THERMS = 350 * 0.95; // estimate: a 95% furnace using 350 therms

function centralAir(load: number, gasHeat: boolean): UseTable {
  const kwhAt = (seer2: number) => load / seer2;
  const thermsAt = (afue: number) => (gasHeat ? HEATING_LOAD_THERMS / afue : 0);
  return {
    vintages: [
      { from: 2023, kwh: kwhAt(13.4), therms: thermsAt(0.8), basis: 'federal minimum efficiency for systems made since 2023' },
      { from: 2006.06, kwh: kwhAt(13 * SEER_TO_SEER2), therms: thermsAt(0.8), basis: 'federal minimum efficiency for systems made from 2006 to 2022' },
      { from: -Infinity, kwh: kwhAt(10 * SEER_TO_SEER2), therms: thermsAt(0.78), basis: 'federal minimum efficiency for systems made before 2006' },
    ],
    newStandard: { kwh: kwhAt(13.4), therms: thermsAt(0.8) },
    newEnergyStar: { kwh: kwhAt(15.2), therms: thermsAt(0.95) },
  };
}

/* ---- Water heaters: 50 gallon tank, scaled by the change in the standard --- */

const WH_ELECTRIC_2004 = 0.97 - 0.00132 * 50;
const WH_ELECTRIC_2015 = 0.96 - 0.0003 * 50;
const WH_GAS_2004 = 0.67 - 0.0019 * 50;
const WH_GAS_2015 = 0.675 - 0.0015 * 50;
const WH_ELECTRIC_NOW: AnnualUse = { kwh: 4200 * (WH_ELECTRIC_2004 / WH_ELECTRIC_2015), therms: 0 };
const WH_GAS_NOW: AnnualUse = { kwh: 0, therms: 215 * (WH_GAS_2004 / WH_GAS_2015) };
const WH_NEW_BASIS = 'estimate for a 50-gallon tank made to the April 2015 federal standard';
const WH_OLD_BASIS = 'estimate for a 50-gallon tank made before the April 2015 federal standard';

/** Same use whatever the age: no federal limit separates old units from new. */
function ageIndependent(kwh: number, therms = 0): UseTable {
  return {
    vintages: [{ from: -Infinity, kwh, therms, basis: 'estimate; no federal energy limit separates older units from newer ones' }],
    newStandard: { kwh, therms },
    newEnergyStar: { kwh, therms },
  };
}

function washer(from: number, date: string, old: number, standard: number, star: number): UseTable {
  return {
    vintages: [
      { from, kwh: standard, therms: 0, basis: `estimate for washers made to the ${date} federal standard` },
      { from: -Infinity, kwh: old, therms: 0, basis: `estimate for washers made before the ${date} federal standard` },
    ],
    newStandard: { kwh: standard, therms: 0 },
    newEnergyStar: { kwh: star, therms: 0 },
  };
}

const ELECTRIC: Record<ApplianceCategory, UseTable> = {
  refrigerator_freestanding: fridge(FRIDGE_2014),
  refrigerator_builtin: fridge(BUILTIN_2014),
  washer_frontload: washer(2015.18, 'March 2015', 190, 145, 100),
  washer_topload: washer(2018, 'January 2018', 230, 185, 140),
  dryer: {
    vintages: [
      { from: 2015, kwh: DRYER_LB_PER_YEAR / 3.73, therms: 0, basis: DRYER_NEW_BASIS },
      { from: -Infinity, kwh: DRYER_LB_PER_YEAR / 3.01, therms: 0, basis: DRYER_OLD_BASIS },
    ],
    newStandard: { kwh: DRYER_LB_PER_YEAR / 3.73, therms: 0 },
    newEnergyStar: { kwh: DRYER_LB_PER_YEAR / 3.93, therms: 0 },
  },
  dishwasher: {
    vintages: [
      { from: 2013.41, kwh: 307, therms: 0, basis: 'federal limit for dishwashers made since May 2013' },
      { from: -Infinity, kwh: 355, therms: 0, basis: 'federal limit for dishwashers made before May 2013' },
    ],
    newStandard: { kwh: 307, therms: 0 },
    newEnergyStar: { kwh: 240, therms: 0 },
  },
  range_gas: ageIndependent(450),
  range_electric: ageIndependent(470),
  oven: ageIndependent(520),
  water_heater: {
    vintages: [
      { from: 2015.29, ...WH_ELECTRIC_NOW, basis: WH_NEW_BASIS },
      { from: -Infinity, kwh: 4200, therms: 0, basis: WH_OLD_BASIS },
    ],
    newStandard: WH_ELECTRIC_NOW,
    newEnergyStar: { kwh: 3200, therms: 0 },
  },
  microwave_otr: {
    vintages: [
      { from: 2016.46, kwh: 100, therms: 0, basis: 'estimate for microwaves made to the June 2016 federal standby limit' },
      { from: -Infinity, kwh: 120, therms: 0, basis: 'estimate for microwaves made before the June 2016 federal standby limit' },
    ],
    newStandard: { kwh: 100, therms: 0 },
    newEnergyStar: { kwh: 100, therms: 0 },
  },
  hvac_central: centralAir(COOLING_LOAD, false),
};

const GAS: Partial<Record<ApplianceCategory, UseTable>> = {
  dryer: {
    vintages: [
      { from: 2015, ...gasDryer(3.3), basis: DRYER_NEW_BASIS },
      { from: -Infinity, ...gasDryer(2.67), basis: DRYER_OLD_BASIS },
    ],
    newStandard: gasDryer(3.3),
    newEnergyStar: gasDryer(3.48),
  },
  range_gas: ageIndependent(35, 34),
  range_electric: ageIndependent(35, 34),
  oven: ageIndependent(40, 36),
  water_heater: {
    vintages: [
      { from: 2015.29, ...WH_GAS_NOW, basis: WH_NEW_BASIS },
      { from: -Infinity, kwh: 0, therms: 215, basis: WH_OLD_BASIS },
    ],
    newStandard: WH_GAS_NOW,
    newEnergyStar: { kwh: 0, therms: 185 },
  },
  hvac_central: centralAir(COOLING_LOAD_GAS_HOME, true),
};

export interface ResolvedEnergyUse {
  current: AnnualUse;
  replacement: AnnualUse;
  basis: string;
}

/** Annual use of the current unit (by manufacture year) and its replacement. */
export function resolveEnergyUse(
  category: ApplianceCategory,
  fuel: FuelType,
  manufactureYear: number,
  energyStarReplacement: boolean,
): ResolvedEnergyUse {
  const gas = APPLIANCES[category].fuelDependent && fuel === 'gas' ? GAS[category] : undefined;
  const table = gas ?? ELECTRIC[category];
  const vintage =
    table.vintages.find((v) => manufactureYear >= v.from) ?? table.vintages[table.vintages.length - 1];
  return {
    current: { kwh: vintage.kwh, therms: vintage.therms },
    replacement: energyStarReplacement ? table.newEnergyStar : table.newStandard,
    basis: vintage.basis,
  };
}
