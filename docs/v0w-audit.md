# V0W-01: read-only audit

Repository: `Oak-Main/Fix-Replace`, base `main` at `3d76b75`. Live site checked: `https://www.repair-or-replace.net/` and `/how-it-works` (both HTTP 200).
This audit changes no app code. The only file it adds is this one.

## (a) Ad, affiliate, analytics and structured-data code

### Analytics: present (Google Analytics 4)

| File | What it does |
| --- | --- |
| `app/layout.tsx` (lines 98–100) | Loads `https://www.googletagmanager.com/gtag/js?id=G-RSMKQ5ZTYN` and an inline `ga4-init` script through `next/script` (`afterInteractive`), on every page. The code comment says it is disclosed in `/privacy`. |
| `next.config.mjs` (lines 27, 31) | The CSP allows `https://www.googletagmanager.com` in `script-src` and `*.google-analytics.com` / `*.analytics.google.com` in `connect-src`. |

Live site: both pages checked load `googletagmanager.com/gtag/js?id=G-RSMKQ5ZTYN`.
The code has no other analytics: no `@vercel/analytics`, Speed Insights, Plausible, PostHog, Umami, Fathom or Clarity.

### Affiliate links: present in code, shown only after a calculation

| File | Role |
| --- | --- |
| `src/core/monetization.ts` | Builds the outbound links: RepairClinic part search (line 60), plus Amazon (82), Home Depot (95), Best Buy (101) and Wayfair (107) new-unit searches. It also writes the FTC disclosure text. The RepairClinic partner ID is still the placeholder `UNSET_REPAIRCLINIC_PARTNER_ID`, so RepairClinic links go out untracked for now. |
| `src/core/types.ts` (lines 197–224) | `AffiliateLink`, `LeadGenOption` and `MonetizationResult` types, including the `disclosure` field. |
| `lib/result.ts` (line 107) | Client-side response type that carries `affiliateLinks`. |
| `components/result/partner-links.tsx` | Renders the "Optional next steps" block, with the disclosure and `rel="nofollow sponsored noopener noreferrer"` links. |
| `components/result/result-document.tsx` | Mounts `PartnerLinks`. |
| `app/about/page.tsx`, `app/terms/page.tsx` | Copy that mentions affiliate links. |
| `test/monetization.test.ts`, `test/smoke.test.ts`, `test/properties.test.ts` | Tests that cover monetization. |

Live site: the static HTML of both pages has no `sponsored` links. That is expected, because the links render only on a result, after the calculator runs.

### Ads: no ad code

- `src/core/monetization.ts` line 163 hard-codes `showDisplayAds: false`, and no component reads that flag.
- The code has no AdSense, GPT or `data-ad-slot` markup. The only match is `visual-tests/tests/pages.visual.mjs` line 25, a screenshot-masking selector list (`ins.adsbygoogle`, `[data-ad-slot]` …). That is test tooling, not an ad slot.
- Live site: neither page checked has `adsbygoogle` or `googlesyndication`.

### Structured data (JSON-LD): present

| File | Notes |
| --- | --- |
| `lib/json-ld.ts` | Builders: `jsonLdScript`, `organizationLd`, `websiteLd`, `articleLd`, `faqLd`, `breadcrumbLd`, `graphLd`, `webPage`, the `JsonLd` component, and aliases. The types it emits are Organization (with PostalAddress and ContactPoint), WebSite (with SearchAction and EntryPoint), Article, WebPage, FAQPage (Question and Answer) and BreadcrumbList (ListItem). |
| `lib/site.ts` | Site constants that the schema uses. |
| `app/page.tsx` | `graphLd(organizationLd(), websiteLd(), faqLd(FAQS))` |
| `app/about/page.tsx`, `app/cost-guides/page.tsx`, `app/cost-guides/[slug]/page.tsx`, `app/for-technicians/page.tsx`, `app/how-it-works/page.tsx`, `app/local-costs/page.tsx`, `app/local-costs/[slug]/page.tsx`, `app/methodology/page.tsx`, `app/privacy/page.tsx`, `app/recall-checks/page.tsx`, `app/terms/page.tsx` | Each renders `<script type="application/ld+json">`. |
| `components/home/faq-section.tsx` | The FAQ content that feeds `faqLd`. |
| `next.config.mjs` | Matched a schema-related keyword. |

Live site: `/` serves Organization, WebSite, SearchAction and FAQPage (6 Question/Answer pairs). `/how-it-works` serves Organization, WebSite and BreadcrumbList (2 ListItems).

## (b) Routes under `app/` and links from `lib/navigation.ts`

`lib/navigation.ts` exports `primaryLinks` (desktop header), `secondaryLinks` (mobile drawer) and `footerNav` (footer).

| Route | Source file | Linked from `lib/navigation.ts`? |
| --- | --- | --- |
| `/` | `app/page.tsx` | Yes, as `/#calculator-heading` (primary and footer). The anchor `id="calculator-heading"` exists in `components/home/calculator-card.tsx`. |
| `/about` | `app/about/page.tsx` | Yes (secondary, footer) |
| `/components` | `app/components/page.tsx` | No |
| `/cost-guides` | `app/cost-guides/page.tsx` | Yes (primary, footer) |
| `/cost-guides/[slug]` | `app/cost-guides/[slug]/page.tsx` | Yes, 9 footer links: refrigerators, washing-machines, dishwashers, dryers, wall-ovens, ranges, microwaves, water-heaters, hvac. All 9 match `GUIDE_SLUGS` in `lib/page-data.ts`, so no guide is left out and none is extra. |
| `/for-technicians` | `app/for-technicians/page.tsx` | Yes (secondary, footer) |
| `/how-it-works` | `app/how-it-works/page.tsx` | Yes (primary, footer) |
| `/local-costs` | `app/local-costs/page.tsx` | Yes (primary, footer) |
| `/local-costs/[slug]` | `app/local-costs/[slug]/page.tsx` | No. It is linked from `app/local-costs/page.tsx` and the metro/guide templates instead. |
| `/methodology` | `app/methodology/page.tsx` | Yes (secondary, footer) |
| `/privacy` | `app/privacy/page.tsx` | Yes (footer only) |
| `/r` | `app/r/page.tsx` (+ `app/r/layout.tsx`) | No |
| `/recall-checks` | `app/recall-checks/page.tsx` | Yes (secondary, footer) |
| `/terms` | `app/terms/page.tsx` | Yes (footer only) |
| `/api/calculate` | `app/api/calculate/route.ts` | No (API) |
| `/api/catalog` | `app/api/catalog/route.ts` | No (API) |
| `/api/report` | `app/api/report/route.ts` | No (API) |
| `/og` | `app/og/route.tsx` | No (image route) |
| `/manifest.webmanifest` | `app/manifest.ts` | No (metadata) |
| `/robots.txt` | `app/robots.ts` | No (metadata) |
| `/sitemap.xml` | `app/sitemap.ts` | No (metadata) |
| (404) | `app/not-found.tsx` | n/a |

**Broken links: none.** Every `href` in `lib/navigation.ts` resolves to an existing route, and the one hash target exists.

## (c) Public functions in `src/core`

"Public" here means the functions re-exported from `src/core/index.ts`. That file also re-exports every type from `./types` (`export * from './types'`). `reliability()` in `weibull.ts` is exported from its own module but is **not** re-exported from the index, so it is left out below.

```ts
// decision.ts
export async function calculateDecision(
  input: CalculationInput,
  options: DecisionOptions = {},
): Promise<CalculationResult>

export interface DecisionOptions {
  discountRate?: number;                                  // defaults to 0.05
  recallLookup?: (upc: string) => Promise<RecallResult>;
}

// catalog.ts — no return type annotation; the return type is inferred
export function getCatalog()

// weibull.ts
export function fitWeibull(category: ApplianceCategory, tier: BrandTier): WeibullParams
export function conditionalSurvival(
  params: WeibullParams,
  ageYears: number,
  deltaYears: number,
): number
export function medianRemainingYears(params: WeibullParams, ageYears: number): number
export function computeRul(
  category: ApplianceCategory,
  tier: BrandTier,
  ageYears: number,
): RulResult

// WeibullParams is declared in weibull.ts and is not re-exported from index.ts
export interface WeibullParams {
  shape: number;
  scaleYears: number;
}

// repairCost.ts
export function computeRepairCost(
  category: ApplianceCategory,
  tier: BrandTier,
  ageYears: number,
  quote: number,
  laborMultiplier: number,
): RepairCostResult

// energy.ts
export function computeEnergy(
  category: ApplianceCategory,
  fuel: FuelType,
  location: LocationInput | undefined,
  energyStarReplacement: boolean,
): EnergyResult

// npc.ts — NpcInput is not re-exported from index.ts
export function computeNpc(input: NpcInput): NpcResult

export interface NpcInput {
  category: ApplianceCategory;
  tier: BrandTier;
  expectedRepairCost: number;
  annualOldEnergy: number;
  annualNewEnergy: number;
  newUnitPrice: number;
  ancillary: ReplacementAncillary;
  discountRate: number;
  oldRemainingYears: number;
}

// safety.ts
export function evaluateSafety(
  category: ApplianceCategory,
  faultComponent: string | undefined | null,
): SafetyResult

// confidence.ts — ConfidenceInput is not re-exported from index.ts
export function evaluateConfidence(input: ConfidenceInput): ConfidenceResult

export interface ConfidenceInput {
  category: ApplianceCategory;
  faultComponent: string | undefined | null;
  ageYears: number;
  repairQuote: number;
  laborMultiplier: number;
  hasLocation: boolean;
  locationUnresolved?: boolean;
  componentKnown: boolean;
}

// monetization.ts — MonetizationInput is not re-exported from index.ts
export function buildMonetization(input: MonetizationInput): MonetizationResult

export interface MonetizationInput {
  verdict: Verdict;
  category: ApplianceCategory;
  tier: BrandTier;
  faultComponent: string | undefined | null;
  safety: SafetyResult;
  invoiceLow: number;
  invoiceHigh: number;
}
```

Types re-exported from `src/core/types.ts`: `ApplianceCategory`, `BrandTier` (`'budget' | 'mid' | 'premium'`), `FuelType` (`'gas' | 'electric'`), `Verdict` (`'repair' | 'replace' | 'uncertain'`), `ConfidenceLevel` (`'high' | 'moderate' | 'low' | 'suppressed'`), `CalculationInput`, `LocationInput`, `RulResult`, `RepairCostResult`, `EnergyResult`, `NpcResult`, `NpcBreakdown`, `SafetyResult`, `ConfidenceResult`, `RecallResult`, `RecallMatch`, `AffiliateLink`, `LeadGenOption`, `MonetizationResult`, `ProvenanceNote`, `CalculationResult`, `ResolvedInput`.

`ReplacementAncillary` (used by `NpcInput`) is imported from outside `types.ts`, so it is not part of the index's re-exports.
