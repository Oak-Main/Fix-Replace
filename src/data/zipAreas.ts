/**
 * What the first three digits of a ZIP code say about where it is.
 *
 * Both tables were built from the 42,788 ZIP codes in the public `zipcodes`
 * 3.0.1 data set. A prefix is listed under a metro when most of its ordinary ZIP
 * codes sit in a county of that metro (OMB July 2023 areas), so wages near a
 * metro's edge are approximate. States are exact apart from the codes in
 * ZIP_STATE_EXCEPTIONS. Puerto Rico, the Pacific and Virgin Islands and military
 * mail are left out because EIA publishes no comparable price, so they use
 * national figures.
 */

const STATE_PREFIXES: Record<string, string> = {
  AK: '995-999',
  AL: '350-352 354-369',
  AR: '716-729',
  AZ: '850-853 855-857 859-860 863-865',
  CA: '900-908 910-928 930-961',
  CO: '800-816',
  CT: '060-069',
  DC: '200 202-205 569 888',
  DE: '197-199',
  FL: '320-339 341-342 344 346-347 349',
  GA: '300-319 398-399',
  HI: '967-968',
  IA: '500-516 520-528',
  ID: '832-838',
  IL: '600-620 622-629',
  IN: '460-479',
  KS: '660-662 664-679',
  KY: '400-418 420-427',
  LA: '700-701 703-708 710-714',
  MA: '010-027 055',
  MD: '206-212 214-219',
  ME: '039-049',
  MI: '480-499',
  MN: '550-551 553-567',
  MO: '630-631 633-641 644-658',
  MS: '386-397',
  MT: '590-599',
  NC: '270-289',
  ND: '580-588',
  NE: '680-681 683-693',
  NH: '030-038',
  NJ: '070-089',
  NM: '870-871 873-884',
  NV: '889-891 893-895 897-898',
  NY: '005 100-149',
  OH: '430-459',
  OK: '730-731 734-741 743-749',
  OR: '970-979',
  PA: '150-196',
  RI: '028-029',
  SC: '290-299',
  SD: '570-577',
  TN: '370-385',
  TX: '733 750-770 772-799 885',
  UT: '840-847',
  VA: '201 220-246',
  VT: '050-054 056-059',
  WA: '980-986 988-994',
  WI: '530-532 534-535 537-549',
  WV: '247-268',
  WY: '820-831',
};

const METRO_PREFIXES: Record<string, string> = {
  atlanta: '300-303 311 399',
  austin: '733 787',
  boston: '018-024 055',
  charlotte: '282',
  chicago: '464 600-608',
  dallas: '750 752-753 760-761',
  denver: '800-802',
  detroit: '480 482-483',
  houston: '770 772-773 775',
  'las-vegas': '889-891',
  'los-angeles': '900-908 910-918 926-928',
  miami: '330-334',
  minneapolis: '551 554-555',
  nashville: '372',
  'new-york': '005 070-077 079 087-089 100-108 110-119',
  philadelphia: '080-081 189-194 197-198 219',
  phoenix: '850-852',
  portland: '970 972',
  'san-diego': '919-921',
  'san-francisco': '940-941 944 946-948',
  seattle: '980-981 984',
  'washington-dc': '200-205 208-209 220-223',
};

/** ZIP codes whose state differs from the rest of their prefix. */
const ZIP_STATE_EXCEPTIONS = new Map([
  ['06390', 'NY'],
  ['20588', 'MD'],
  ['20598', 'VA'],
  ['72643', 'MO'],
  ['73960', 'TX'],
  ['83414', 'WY'],
]);

function expand(table: Record<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [area, ranges] of Object.entries(table)) {
    for (const range of ranges.split(' ')) {
      const [from, to = from] = range.split('-');
      for (let n = Number(from); n <= Number(to); n++) {
        const prefix = String(n).padStart(3, '0');
        if (out.has(prefix)) throw new Error(`ZIP prefix ${prefix} is listed twice`);
        out.set(prefix, area);
      }
    }
  }
  return out;
}

const PREFIX_TO_STATE = expand(STATE_PREFIXES);
const PREFIX_TO_METRO = expand(METRO_PREFIXES);

export function zipToState(zip: string): string | null {
  return ZIP_STATE_EXCEPTIONS.get(zip) ?? PREFIX_TO_STATE.get(zip.slice(0, 3)) ?? null;
}

export function zipToMetro(zip: string): string | null {
  return PREFIX_TO_METRO.get(zip.slice(0, 3)) ?? null;
}
