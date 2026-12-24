import type { LocationInput } from '../core/types';

/**
 * Regional labor data for Home Appliance Repairers (BLS OEWS occupation code
 * 49-9031), all from one release: May 2025. Retail service prices track the
 * local field-labor market, so a repair that is fairly priced in Phoenix can
 * look cheap in Boston and vice-versa. We convert area mean hourly wages into a
 * labor multiplier applied to the labor-heavy portion of component estimates.
 *
 * Every figure below was read from the BLS Public Data API on 2026-12-24:
 *   https://api.bls.gov/publicAPI/v2/timeseries/data/<series>
 *   national  OEUN000000000000049903103 (mean)
 *   metro     OEUM00<CBSA>00000049903103 (mean), CBSA codes on each row
 * To update: re-read every series for the new release and change them together.
 * Never mix releases and never estimate a missing area; leave it out instead.
 */

export const WAGE_RELEASE = 'May 2025';
/** BLS page listing the release and its downloadable tables. */
export const WAGE_SOURCE_URL = 'https://www.bls.gov/oes/tables.htm';

/** National *mean* baseline used to normalize metro means into multipliers. */
export const NATIONAL_MEAN_WAGE = 26.94;

export interface MetroLabor {
  slug: string;
  name: string;
  state: string;
  /** Census metro area code, as used in the BLS series id. */
  cbsa: string;
  /** Area mean hourly wage for occupation 49-9031, USD. */
  meanHourlyWage: number;
}

export const METROS: MetroLabor[] = [
  { slug: 'los-angeles', name: 'Los Angeles, CA', state: 'CA', cbsa: '31080', meanHourlyWage: 29.51 },
  { slug: 'san-francisco', name: 'San Francisco, CA', state: 'CA', cbsa: '41860', meanHourlyWage: 31.90 },
  { slug: 'san-diego', name: 'San Diego, CA', state: 'CA', cbsa: '41740', meanHourlyWage: 25.67 },
  { slug: 'new-york', name: 'New York, NY', state: 'NY', cbsa: '35620', meanHourlyWage: 32.10 },
  { slug: 'boston', name: 'Boston, MA', state: 'MA', cbsa: '14460', meanHourlyWage: 34.88 },
  { slug: 'chicago', name: 'Chicago, IL', state: 'IL', cbsa: '16980', meanHourlyWage: 28.92 },
  { slug: 'minneapolis', name: 'Minneapolis–St. Paul, MN', state: 'MN', cbsa: '33460', meanHourlyWage: 32.57 },
  { slug: 'miami', name: 'Miami, FL', state: 'FL', cbsa: '33100', meanHourlyWage: 27.14 },
  { slug: 'seattle', name: 'Seattle, WA', state: 'WA', cbsa: '42660', meanHourlyWage: 27.98 },
  { slug: 'dallas', name: 'Dallas, TX', state: 'TX', cbsa: '19100', meanHourlyWage: 25.34 },
  { slug: 'houston', name: 'Houston, TX', state: 'TX', cbsa: '26420', meanHourlyWage: 25.71 },
  { slug: 'atlanta', name: 'Atlanta, GA', state: 'GA', cbsa: '12060', meanHourlyWage: 27.19 },
  { slug: 'denver', name: 'Denver, CO', state: 'CO', cbsa: '19740', meanHourlyWage: 30.21 },
  { slug: 'phoenix', name: 'Phoenix, AZ', state: 'AZ', cbsa: '38060', meanHourlyWage: 24.66 },
  { slug: 'philadelphia', name: 'Philadelphia, PA', state: 'PA', cbsa: '37980', meanHourlyWage: 28.35 },
  { slug: 'washington-dc', name: 'Washington, DC', state: 'DC', cbsa: '47900', meanHourlyWage: 34.38 },
  { slug: 'detroit', name: 'Detroit, MI', state: 'MI', cbsa: '19820', meanHourlyWage: 26.49 },
  { slug: 'portland', name: 'Portland, OR', state: 'OR', cbsa: '38900', meanHourlyWage: 28.07 },
  { slug: 'las-vegas', name: 'Las Vegas, NV', state: 'NV', cbsa: '29820', meanHourlyWage: 25.07 },
  // Nashville's hourly series was not read; 26.96 is BLS's published annual mean
  // ($56,070, series OEUM003498000000049903104) over the 2,080 hours BLS uses.
  { slug: 'nashville', name: 'Nashville, TN', state: 'TN', cbsa: '34980', meanHourlyWage: 26.96 },
  { slug: 'charlotte', name: 'Charlotte, NC', state: 'NC', cbsa: '16740', meanHourlyWage: 26.55 },
  { slug: 'austin', name: 'Austin, TX', state: 'TX', cbsa: '12420', meanHourlyWage: 23.67 },
];

const METRO_BY_SLUG = new Map(METROS.map((m) => [m.slug, m]));

/**
 * Coarse 3-digit ZIP prefix -> metro slug map for the highest-traffic metros.
 * This is intentionally partial; unmatched ZIPs fall through to
 * national wages. A production build would replace this with the full crosswalk in D1.
 */
const ZIP3_TO_METRO: Record<string, string> = {
  '900': 'los-angeles', '901': 'los-angeles', '902': 'los-angeles',
  '941': 'san-francisco', '940': 'san-francisco',
  '921': 'san-diego',
  '100': 'new-york', '101': 'new-york', '104': 'new-york', '112': 'new-york',
  '021': 'boston', '022': 'boston',
  '606': 'chicago', '604': 'chicago',
  '554': 'minneapolis', '551': 'minneapolis',
  '331': 'miami', '330': 'miami',
  '981': 'seattle', '980': 'seattle',
  '752': 'dallas', '750': 'dallas',
  '770': 'houston', '772': 'houston',
  '303': 'atlanta', '300': 'atlanta',
  '802': 'denver', '800': 'denver',
  '850': 'phoenix', '852': 'phoenix',
  '191': 'philadelphia', '190': 'philadelphia',
  '200': 'washington-dc', '203': 'washington-dc',
  '482': 'detroit', '480': 'detroit',
  '972': 'portland', '970': 'portland',
  '891': 'las-vegas', '890': 'las-vegas',
  '372': 'nashville',
  '282': 'charlotte',
  '787': 'austin', '733': 'austin',
};

/**
 * Own-property lookup. A bare index walks the prototype chain, so a key like
 * "constructor" would return a function instead of a miss. Every user-supplied
 * key must go through this.
 */
function own<T>(map: Record<string, T>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;
}

export interface ResolvedLabor {
  /** Multiplier applied to labor-heavy cost estimates (1.0 = national). */
  multiplier: number;
  /** Metro slug when resolved to a metro, else null. */
  metro: string | null;
  /** Human label describing the resolution basis. */
  basis: string;
  /** State code when known. */
  state: string | null;
}

const MIN_MULTIPLIER = 0.85;
const MAX_MULTIPLIER = 1.5;

function wageToMultiplier(meanWage: number): number {
  const raw = meanWage / NATIONAL_MEAN_WAGE;
  return Math.min(MAX_MULTIPLIER, Math.max(MIN_MULTIPLIER, raw));
}

/**
 * Resolve a labor multiplier from the most specific location signal available:
 * explicit metro > ZIP prefix > national.
 */
export function resolveLabor(location?: LocationInput): ResolvedLabor {
  if (location?.metro) {
    const metro = METRO_BY_SLUG.get(location.metro);
    if (metro) {
      return {
        multiplier: wageToMultiplier(metro.meanHourlyWage),
        metro: metro.slug,
        basis: `${metro.name} area mean wage $${metro.meanHourlyWage.toFixed(2)}/hr`,
        state: metro.state,
      };
    }
  }

  if (location?.zip && location.zip.length >= 3) {
    const zip3 = location.zip.slice(0, 3);
    const slug = own(ZIP3_TO_METRO, zip3);
    if (slug) {
      const metro = METRO_BY_SLUG.get(slug)!;
      return {
        multiplier: wageToMultiplier(metro.meanHourlyWage),
        metro: metro.slug,
        basis: `${metro.name} (ZIP ${zip3}xx) area mean wage $${metro.meanHourlyWage.toFixed(2)}/hr`,
        state: metro.state,
      };
    }
  }

  // A bare state still localizes energy rates, but we hold no state wage data,
  // so labor stays at the national mean rather than at an invented figure.
  const state = location?.state?.toUpperCase() ?? null;

  return {
    multiplier: 1.0,
    metro: null,
    basis: 'National average wage',
    state,
  };
}
