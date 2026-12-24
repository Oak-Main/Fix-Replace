import type { LocationInput } from '../core/types';

/**
 * Residential energy prices, by state, exactly as the U.S. Energy Information
 * Administration (EIA) prints them. Every page that quotes a price imports it
 * from here, so the copy cannot say one figure while the calculator uses another.
 *
 *   Electricity: Electric Power Monthly table 5.6.B, residential column. The
 *     year-to-date average is used rather than a single month because the
 *     calculator prices a whole year of use.
 *   Natural gas: Natural Gas Prices, residential, annual, in dollars per
 *     thousand cubic feet, converted at EIA's 10.37 therms per thousand cubic feet.
 *
 * To update: replace a whole table and its release constants together. Never mix
 * releases, and never estimate a missing state.
 */

export const ELECTRIC_RATE_PERIOD = 'January to October 2026';
export const ELECTRIC_RATE_RELEASED = '2026-12-22';
export const ELECTRIC_RATE_URL =
  'https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_b';

export const GAS_RATE_PERIOD = '2025';
export const GAS_RATE_RELEASED = '2026-11-30';
export const GAS_RATE_URL = 'https://www.eia.gov/dnav/ng/ng_pri_sum_a_EPG0_PRS_DMcf_a.htm';

/** EIA's 2025 average: https://www.eia.gov/tools/faqs/faq.php?id=45&t=8 */
export const THERMS_PER_MCF = 10.37;

/** U.S. average residential electricity price, cents per kWh. */
export const NATIONAL_ELECTRIC_CENTS = 18.22;
/** U.S. average residential natural gas price, $ per thousand cubic feet. */
export const NATIONAL_GAS_PER_MCF = 15.23;

/** Residential electricity by state, cents per kWh. */
export const STATE_ELECTRIC_CENTS: Record<string, number> = {
  AK: 27.48, AL: 16.55, AR: 13.85, AZ: 15.32, CA: 32.40, CO: 16.93,
  CT: 27.27, DC: 25.09, DE: 18.21, FL: 15.26, GA: 15.54, HI: 46.97,
  IA: 14.58, ID: 13.15, IL: 19.28, IN: 17.13, KS: 15.34, KY: 14.12,
  LA: 13.30, MA: 30.33, MD: 21.40, ME: 30.34, MI: 21.95, MN: 16.48,
  MO: 14.41, MS: 15.01, MT: 14.35, NC: 15.14, ND: 12.68, NE: 13.08,
  NH: 27.28, NJ: 24.09, NM: 15.59, NV: 13.38, NY: 29.12, OH: 18.91,
  OK: 14.06, OR: 15.56, PA: 21.31, RI: 29.54, SC: 16.05, SD: 14.83,
  TN: 13.68, TX: 16.03, UT: 13.18, VA: 17.09, VT: 24.17, WA: 14.52,
  WI: 19.08, WV: 15.72, WY: 14.22,
};

/** Residential natural gas by state, $ per thousand cubic feet. */
export const STATE_GAS_PER_MCF: Record<string, number> = {
  AK: 12.95, AL: 17.74, AR: 19.16, AZ: 18.78, CA: 21.07, CO: 11.08,
  CT: 17.12, DC: 16.68, DE: 15.97, FL: 25.51, GA: 18.48, HI: 52.38,
  IA: 10.60, ID: 7.69, IL: 11.25, IN: 11.71, KS: 14.46, KY: 14.30,
  LA: 17.51, MA: 25.22, MD: 17.13, ME: 19.31, MI: 10.97, MN: 10.97,
  MO: 15.04, MS: 15.94, MT: 9.13, NC: 18.71, ND: 9.50, NE: 11.46,
  NH: 18.61, NJ: 14.18, NM: 10.30, NV: 13.14, NY: 17.60, OH: 13.93,
  OK: 14.37, OR: 16.71, PA: 15.05, RI: 21.43, SC: 17.38, SD: 9.81,
  TN: 11.71, TX: 19.59, UT: 10.19, VA: 16.83, VT: 18.00, WA: 16.84,
  WI: 10.74, WV: 13.79, WY: 11.74,
};

/** National average residential electricity rate, $/kWh. */
export const NATIONAL_ELECTRIC_RATE = NATIONAL_ELECTRIC_CENTS / 100;
/** National average residential natural gas rate, $/therm. */
export const NATIONAL_GAS_RATE = NATIONAL_GAS_PER_MCF / THERMS_PER_MCF;

const cents = (n: number) => `${n.toFixed(2)} ¢/kWh`;

/** The national price as the site prints it. */
export const NATIONAL_ELECTRIC_LABEL = cents(NATIONAL_ELECTRIC_CENTS);

/** A state's price as the site prints it. Throws at build time on a bad code. */
export function stateElectricLabel(state: string): string {
  const rate = own(STATE_ELECTRIC_CENTS, state);
  if (rate === undefined) throw new Error(`No electricity price for ${state}`);
  return cents(rate);
}

export interface ResolvedEnergyRates {
  electricRate: number;
  gasRate: number;
  /** True when a state-specific rate was found. */
  localized: boolean;
  state: string | null;
}

/** Own-property lookup — a bare index would walk the prototype chain. */
function own(map: Record<string, number>, key: string): number | undefined {
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;
}

export function resolveEnergyRates(location?: LocationInput): ResolvedEnergyRates {
  const state = location?.state?.toUpperCase() ?? null;
  const electric = state ? own(STATE_ELECTRIC_CENTS, state) : undefined;
  const gas = state ? own(STATE_GAS_PER_MCF, state) : undefined;
  if (electric !== undefined && gas !== undefined) {
    return {
      electricRate: electric / 100,
      gasRate: gas / THERMS_PER_MCF,
      localized: true,
      state,
    };
  }
  return {
    electricRate: NATIONAL_ELECTRIC_RATE,
    gasRate: NATIONAL_GAS_RATE,
    localized: false,
    state,
  };
}
