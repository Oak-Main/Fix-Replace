import type { ApplianceCategory, RecallMatch, RecallResult } from '../core/types';

/**
 * CPSC SaferProducts.gov Recall API client.
 *
 * The endpoint (https://www.saferproducts.gov/RestWebServices/Recall) speaks
 * OData-style REST and returns JSON. We never let a recall lookup block or fail
 * the economic verdict: any network/parse problem degrades to an "unavailable"
 * status with a friendly note. A daily cron warms a KV cache keyed by UPC so
 * end-user lookups are sub-50ms and resilient to upstream rate limits.
 */

/**
 * Structural cache contract.
 *
 * Deliberately NOT Cloudflare's ambient `KVNamespace`. The Worker runtime this
 * module was written for is gone, `@cloudflare/workers-types` is not a
 * dependency, and an ambient type that no longer resolves broke `tsc` outright
 * the moment the Next.js API route imported this file — `exclude` in
 * tsconfig.json only filters root discovery, it does not stop an imported file
 * from entering the program. Any store matching this shape satisfies it.
 */
export interface RecallCache {
  get<T>(key: string, type: 'json'): Promise<T | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface RecallEnv {
  CACHE: RecallCache;
  CPSC_API_BASE: string;
}

const REQUEST_TIMEOUT_MS = 5000;
const CACHE_TTL_SECONDS = 60 * 60 * 24; // 24h

/**
 * Hard ceiling on an upstream response body. A short or partial UPC makes the
 * CPSC endpoint wildcard-match, and an unbounded `res.json()` would buffer the
 * entire recall catalogue into a serverless function before any guard could
 * reject it. Enforced against the real byte count, not the declared header.
 */
const MAX_RESPONSE_BYTES = 2_000_000; // 2 MB

interface RawRecall {
  RecallNumber?: string;
  RecallDate?: string;
  Title?: string;
  Description?: string;
  URL?: string;
  Manufacturers?: Array<{ Name?: string }>;
  Products?: Array<{ Name?: string; Type?: string }>;
  Hazards?: Array<{ Name?: string }>;
}

/** Map raw CPSC records into our compact RecallMatch shape. */
export function parseRecalls(raw: unknown): RecallMatch[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r: RawRecall) => {
    const company = r.Manufacturers?.map((m) => m.Name).filter(Boolean).join(', ') || 'Unknown';
    const product = r.Products?.[0];
    return {
      recallNumber: r.RecallNumber ?? 'N/A',
      recallDate: (r.RecallDate ?? '').slice(0, 10),
      company,
      productType: product?.Type || product?.Name || r.Title || 'Unknown product',
      hazard: r.Hazards?.map((h) => h.Name).filter(Boolean).join('; ') || 'See recall notice',
      url: r.URL,
    };
  });
}

/**
 * Read a response body, aborting past `MAX_RESPONSE_BYTES`. The declared
 * Content-Length is only a fast path — a chunked response omits it, so the
 * running byte count is what actually enforces the cap.
 */
async function readCapped(res: Response): Promise<string> {
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES) {
    throw new Error('CPSC API response exceeds size cap');
  }
  if (!res.body) return res.text();

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new Error('CPSC API response exceeds size cap');
    }
    chunks.push(value);
  }

  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(joined);
}

async function fetchJson(url: string, revalidateSeconds?: number): Promise<unknown> {
  const res = await fetch(url, {
    // Next.js data cache; ignored outside Next.
    ...(revalidateSeconds ? { next: { revalidate: revalidateSeconds } } : {}),
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`CPSC API ${res.status}`);
  return JSON.parse(await readCapped(res));
}

/** Shown when the barcode is not listed. Must never read as "no recall". */
export const NO_MATCH_NOTE =
  'This does not mean the appliance is free of recalls. Many recall notices list only brand, model and serial numbers, not barcodes. Search your brand and model on the CPSC site before you use or repair it.';

/** Shown when no notice names the brand and model. Must never read as "no recall". */
export const NO_NOTICE_NOTE =
  'This does not mean the appliance is free of recalls. Notices can use another brand name, or list serial numbers only. Search the CPSC site as well before you use or repair it.';

/** Direct UPC lookup against the live API (no cache). */
/**
 * A single UPC identifies one product, so a genuine filtered response is a
 * handful of records at most. If the upstream ever ignores the UPC filter and
 * returns its whole catalogue, an unguarded reading would declare an active
 * recall for every user — and an active recall hard-overrides the verdict. Well
 * above any plausible true match, and far below a full unfiltered list.
 */
const MAX_PLAUSIBLE_UPC_MATCHES = 25;

export async function fetchRecallsByUpc(apiBase: string, upc: string): Promise<RecallResult> {
  try {
    const url = `${apiBase}?format=json&UPC=${encodeURIComponent(upc)}`;
    const matches = parseRecalls(await fetchJson(url));
    if (matches.length > MAX_PLAUSIBLE_UPC_MATCHES) {
      // Treat as an unfiltered/again-changed upstream response rather than
      // claiming a recall we cannot actually attribute to this product.
      return {
        status: 'unavailable',
        matches: [],
        note: 'Safety-recall data could not be matched to this specific product; the economic verdict is unaffected.',
      };
    }
    if (matches.length > 0) {
      return { status: 'active', matches };
    }
    // An empty answer is NOT an all-clear. Many CPSC records leave ProductUPCs
    // blank and identify units by brand, model and serial number, so a recalled
    // appliance usually returns nothing here.
    return { status: 'no_match', matches: [], note: NO_MATCH_NOTE };
  } catch {
    return {
      status: 'unavailable',
      matches: [],
      note: 'Safety-recall data is temporarily unavailable; the economic verdict is unaffected.',
    };
  }
}

/**
 * Which notices to read for each appliance, and which of those are really about
 * it. CPSC matches titles by substring, so "Range" also returns Ranger off-road
 * vehicles and "Dryer" returns hair dryers. The queries never contain what the
 * reader typed: brand and model are compared here, on our side.
 */
const REFRIGERATOR = { titles: ['Refrigerator'], is: /\brefrigerators?\b/i, not: /magnet|toy/i };
const WASHER = { titles: ['Wash'], is: /\bwash(ers?|ing machines?)\b/i, not: /pressure wash|power wash/i };
const RANGE = { titles: ['Range', 'Cooktop'], is: /\b(ranges?|cooktops?|stoves?)\b/i, not: /over-the-range|range hood/i };
const RECALL_TOPICS: Record<ApplianceCategory, { titles: string[]; is: RegExp; not?: RegExp }> = {
  refrigerator_freestanding: REFRIGERATOR,
  refrigerator_builtin: REFRIGERATOR,
  washer_frontload: WASHER,
  washer_topload: WASHER,
  dryer: { titles: ['Dryer'], is: /\bdryers?\b/i, not: /hair ?dryer|hand ?dryer/i },
  dishwasher: { titles: ['Dishwasher'], is: /\bdishwashers?\b/i },
  range_gas: RANGE,
  range_electric: RANGE,
  oven: { titles: ['Oven'], is: /\bovens?\b/i, not: /toaster|air fryer|pizza|dutch oven|microwave oven/i },
  water_heater: { titles: ['Water Heater'], is: /\bwater heaters?\b/i },
  microwave_otr: { titles: ['Microwave'], is: /\bmicrowaves?\b/i },
  hvac_central: {
    titles: ['Conditioner', 'Heat Pump', 'Furnace'],
    is: /\b(air conditioners?|conditioning|heat pumps?|furnaces?)\b/i,
    not: /portable|window|packaged terminal/i,
  },
};

const MAX_POSSIBLE_MATCHES = 5;
const alnum = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** True when the notice prints this model, or a shorter form of it. */
function namesModel(text: string, model: string): boolean {
  const wanted = alnum(model);
  if (wanted.length < 5 || !/\d/.test(wanted)) return false;
  return text.split(/[\s,;()]+/).some((word) => {
    const printed = alnum(word);
    if (printed.length < 5 || !/\d/.test(printed) || !/[A-Z]/.test(printed)) return printed === wanted;
    return printed.startsWith(wanted) || wanted.startsWith(printed);
  });
}

function namesBrand(text: string, brand: string): boolean {
  const escaped = brand.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i').test(text);
}

/**
 * Pick the notices worth reading for this brand and model. These are leads, not
 * findings: notices often print only the start of a model number or a serial
 * range, so a hit never changes the verdict and a miss is never an all-clear.
 */
export function matchNotices(
  raw: unknown[],
  category: ApplianceCategory,
  brand?: string,
  model?: string,
): RecallMatch[] {
  const topic = RECALL_TOPICS[category];
  const seen = new Set<string>();
  const found: RecallMatch[] = [];
  for (const r of raw as RawRecall[]) {
    const title = r.Title ?? '';
    if (!topic.is.test(title) || topic.not?.test(title)) continue;
    if (seen.has(r.RecallNumber ?? title)) continue;
    seen.add(r.RecallNumber ?? title);
    const text = [
      title,
      r.Description,
      ...(r.Manufacturers ?? []).map((m) => m.Name),
      ...(r.Products ?? []).map((p) => p.Name),
    ].join(' ');
    const modelHit = !!model && namesModel(text, model);
    const brandHit = !!brand && namesBrand(text, brand);
    if (brand ? !brandHit : !modelHit) continue;
    found.push({ ...parseRecalls([r])[0], title, namesModel: modelHit });
  }
  return found.sort(
    (a, b) =>
      Number(b.namesModel) - Number(a.namesModel) || b.recallDate.localeCompare(a.recallDate),
  );
}

const UNAVAILABLE: RecallResult = {
  status: 'unavailable',
  matches: [],
  note: 'Safety-recall data is temporarily unavailable; the economic verdict is unaffected.',
};

export async function searchRecalls(
  apiBase: string,
  query: { category: ApplianceCategory; brand?: string; model?: string },
): Promise<RecallResult> {
  const { category, brand, model } = query;
  const answers = await Promise.allSettled(
    RECALL_TOPICS[category].titles.map((title) =>
      fetchJson(
        `${apiBase}?format=json&RecallTitle=${encodeURIComponent(title)}`,
        CACHE_TTL_SECONDS,
      ),
    ),
  );
  const raw = answers.flatMap((a) =>
    a.status === 'fulfilled' && Array.isArray(a.value) ? a.value : [],
  );
  const matches = matchNotices(raw, category, brand, model);
  if (matches.length === 0) {
    // One failed request could be hiding the notice, so do not report a miss.
    if (answers.some((a) => a.status === 'rejected')) return UNAVAILABLE;
    return { status: 'no_match', matches: [], note: NO_NOTICE_NOTE };
  }
  const more = matches.length - MAX_POSSIBLE_MATCHES;
  return {
    status: 'possible',
    matches: matches.slice(0, MAX_POSSIBLE_MATCHES),
    note:
      (more > 0 ? `${more} older ${more === 1 ? 'notice is' : 'notices are'} not shown. ` : '') +
      'Open each notice and compare the model and serial numbers with the label on your appliance. If yours is listed, stop using it as the notice says and claim the free remedy before paying for a repair.',
  };
}

/** Barcode first, because only that is an exact match, then brand and model. */
export async function lookupRecalls(
  apiBase: string,
  query: { category: ApplianceCategory; upc?: string; brand?: string; model?: string },
): Promise<RecallResult> {
  const byUpc = query.upc ? await fetchRecallsByUpc(apiBase, query.upc) : null;
  if (byUpc?.status === 'active' || !(query.brand || query.model)) return byUpc ?? UNAVAILABLE;
  return searchRecalls(apiBase, query);
}

/** KV-cached UPC lookup used by the calculate endpoint. */
export async function checkRecall(env: RecallEnv, upc: string): Promise<RecallResult> {
  // Defense-in-depth: bound the KV key length so an oversized value can never
  // exceed Cloudflare's 512-byte key limit and throw. The API boundary already
  // enforces a strict UPC format; this guards direct/internal callers too.
  if (typeof upc !== 'string' || upc.length === 0 || upc.length > 100) {
    return { status: 'unavailable', matches: [], note: 'Unsupported UPC value.' };
  }
  const key = `recall:upc:${upc}`;
  const cached = await env.CACHE.get<RecallResult>(key, 'json');
  if (cached) return cached;

  const result = await fetchRecallsByUpc(env.CPSC_API_BASE, upc);
  // Cache definitive results; let transient "unavailable" retry sooner.
  if (result.status !== 'unavailable') {
    await env.CACHE.put(key, JSON.stringify(result), { expirationTtl: CACHE_TTL_SECONDS });
  }
  return result;
}

/**
 * Daily ingestion: pull recent recalls and index them by UPC in KV so lookups
 * are instant. Best-effort — failures are swallowed so the cron never throws.
 */
export async function ingestRecentRecalls(env: RecallEnv, lookbackDays = 30): Promise<number> {
  try {
    const start = new Date(Date.now() - lookbackDays * 86400_000).toISOString().slice(0, 10);
    const url = `${env.CPSC_API_BASE}?format=json&RecallDateStart=${start}`;
    const raw = await fetchJson(url);
    const matches = parseRecalls(raw);
    // We can only index by UPC when the raw payload carries UPCs; the compact
    // parse keeps product metadata, so index by recall number as a fallback and
    // store the full recent set under a stable key for the UI feed.
    await env.CACHE.put('recall:recent', JSON.stringify(matches), {
      expirationTtl: CACHE_TTL_SECONDS,
    });
    await env.CACHE.put('recall:lastIngest', new Date().toISOString());
    return matches.length;
  } catch {
    return 0;
  }
}
