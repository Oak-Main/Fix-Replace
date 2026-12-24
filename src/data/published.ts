import { APPLIANCES } from './appliances';
import { getExpectedLifespanYears } from './lifespans';
import { METROS, NATIONAL_MEAN_WAGE } from './laborRates';
import type { ApplianceCategory, BrandTier } from '../core/types';

/**
 * Figures the pages quote about the calculator, derived from the values the
 * calculator runs on. Write copy from these, never from a typed-in number.
 */

/** Day the public copy and its sources were last checked together. */
export const LAST_UPDATED = '2026-12-24';
export const LAST_UPDATED_LONG = new Date(`${LAST_UPDATED}T00:00:00Z`).toLocaleDateString('en-US', {
  timeZone: 'UTC',
  dateStyle: 'long',
});

const TIERS: BrandTier[] = ['budget', 'mid', 'premium'];
const lives = (Object.keys(APPLIANCES) as ApplianceCategory[]).flatMap((c) =>
  TIERS.map((t) => getExpectedLifespanYears(c, t)),
);

/** Shortest and longest period any comparison runs over. */
export const HORIZON_MIN_YEARS = Math.min(...lives);
export const HORIZON_MAX_YEARS = Math.max(...lives);
export const HORIZON_LABEL = `${HORIZON_MIN_YEARS} to ${HORIZON_MAX_YEARS} years`;

export const LIFESPAN_SOURCE = 'InterNACHI life expectancy chart';
export const LIFESPAN_SOURCE_URL = 'https://www.nachi.org/life-expectancy.htm';

export const NATIONAL_WAGE_LABEL = `$${NATIONAL_MEAN_WAGE.toFixed(2)}/hr`;
export const METRO_COUNT = METROS.length;

const byWage = [...METROS].sort((a, b) => a.meanHourlyWage - b.meanHourlyWage);
const wage = (m: (typeof METROS)[number]) =>
  `$${m.meanHourlyWage.toFixed(2)}/hr in ${m.name.split(',')[0]}`;
export const LOWEST_WAGE_LABEL = wage(byWage[0]);
export const HIGHEST_WAGE_LABEL = wage(byWage[byWage.length - 1]);
