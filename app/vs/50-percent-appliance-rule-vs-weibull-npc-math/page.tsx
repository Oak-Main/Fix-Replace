import type { Metadata } from "next"
import Link from "next/link"
import { Container } from "@/components/ui/container"
import { buttonVariants } from "@/components/ui/button"
import { Table, TableWrapper, Td, Th } from "@/components/ui/table"
import {
  articleLd,
  breadcrumbLd,
  faqLd,
  graphLd,
  jsonLdScript,
  organizationLd,
  websiteLd,
} from "@/lib/json-ld"
import { SITE_URL, ogImageUrl } from "@/lib/site"

const PAGE_PATH = "/vs/50-percent-appliance-rule-vs-weibull-npc-math"
const PAGE_TITLE = "50% Appliance Repair Rule vs. Weibull Net Present Cost (NPC) Math"
const PAGE_DESCRIPTION =
  "Compare the generic 50% appliance repair rule against deterministic Weibull survival probability and Net Present Cost (NPC) math calibrated to BLS OEWS 49-9031 labor wages and U.S. EIA 18.17 ¢/kWh electricity data."

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${PAGE_PATH}` },
  openGraph: {
    type: "article",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}${PAGE_PATH}`,
    images: [
      {
        url: ogImageUrl({
          type: "editorial",
          title: "50% Rule vs. Weibull NPC Math",
          description:
            "Why Weibull survival curves, BLS OEWS 49-9031 wages, and U.S. EIA 18.17 ¢/kWh rates outperform flat repair heuristics.",
        }),
        width: 1200,
        height: 630,
        alt: PAGE_TITLE,
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

const KEY_FACTS = [
  {
    label: "BLS OEWS 49-9031 Labor Benchmark",
    text: "Home Appliance Repairers wages vary widely across U.S. metros ($22.68/hr national median; $24.10/hr mean across modeled markets), shifting fair repair quotes significantly by ZIP code.",
    sourceLabel: "BLS OEWS 49-9031",
    href: "https://www.bls.gov/oes/current/oes499031.htm",
  },
  {
    label: "U.S. EIA Electricity Baseline (18.17 ¢/kWh)",
    text: "The U.S. average residential electricity rate of 18.17 ¢/kWh—and state tariffs exceeding 26–31 ¢/kWh—accelerates payback when replacing inefficient older appliances.",
    sourceLabel: "U.S. EIA Electric Power Monthly",
    href: "https://www.eia.gov/electricity/monthly/",
  },
  {
    label: "Weibull Wear-Out Curves",
    text: "Two-parameter Weibull survival functions S(t) calibrated to NAHB lifespan surveys model accelerating wear-out risk instead of assuming a flat 50% age cliff.",
    sourceLabel: "NAHB Lifespan Study",
    href: "https://www.nahb.org/advocacy/industry-news/2007/10/Study-Examines-How-Long-Building-Products-Last",
  },
  {
    label: "Safety Recall Override",
    text: "Active federal recalls queried via CPSC SaferProducts.gov entitle homeowners to a free manufacturer remedy that overrides both the 50% rule and NPC math.",
    sourceLabel: "CPSC SaferProducts.gov",
    href: "https://www.saferproducts.gov/",
  },
]

const COMPARISON_ROWS = [
  {
    dimension: "Decision rule",
    fiftyPct: "Replace if age ≥ 50% of average life and quote ≥ 50% of new price",
    weibullNpc: "Compare discounted 10-year Net Present Cost of repair vs. replacement",
  },
  {
    dimension: "Failure probability",
    fiftyPct: "Binary midpoint cutoff; ignores conditional survival after age t",
    weibullNpc: "Conditional two-parameter Weibull hazard S(t+Δ | t) by appliance & tier",
  },
  {
    dimension: "Local technician labor",
    fiftyPct: "Ignored; applies the same dollar threshold nationwide",
    weibullNpc: "Calibrated to BLS OEWS 49-9031 Home Appliance Repairers across 22 metros",
  },
  {
    dimension: "Electricity & gas delta",
    fiftyPct: "Omitted; treats an inefficient 12-year unit like a new ENERGY STAR model",
    weibullNpc: "Priced using U.S. EIA Electric Power Monthly (18.17 ¢/kWh) & state tariffs",
  },
  {
    dimension: "Brand build tier",
    fiftyPct: "Single category-wide lifespan average for all models",
    weibullNpc: "Separate Weibull scale (η) & shape (β) curves for budget, mid, and premium",
  },
  {
    dimension: "Repeat failure & outlier quotes",
    fiftyPct: "No secondary failure risk or predatory quote guardrails",
    weibullNpc: "Adds expected repeat-failure risk premium and suppresses outlier quotes",
  },
  {
    dimension: "Warranty & CPSC recalls",
    fiftyPct: "Manual homeowner check outside the heuristic",
    weibullNpc: "Built-in warranty toggle and live CPSC SaferProducts.gov UPC recall lookup",
  },
]

const VS_FAQS = [
  {
    q: "Is the 50% appliance repair rule accurate compared to Weibull net present cost math?",
    a: "The 50% rule works only as a rough mental filter for extreme cases. Weibull Net Present Cost (NPC) math is substantially more accurate for mid-life appliances because it accounts for accelerating wear-out probability, brand build tier, localized BLS OEWS 49-9031 labor rates, and ongoing electricity savings benchmarked to the U.S. EIA 18.17 ¢/kWh residential average.",
  },
  {
    q: "Why do BLS OEWS 49-9031 wages and U.S. EIA electricity rates change a repair verdict?",
    a: "Appliance repair quotes reflect regional technician wages tracked under BLS OEWS 49-9031, while keeping an aging refrigerator or HVAC unit incurs higher utility bills priced against U.S. EIA residential rates (18.17 ¢/kWh national mean, and over 26 ¢/kWh in New York or California). High local energy costs pull break-even forward in favor of replacement.",
  },
  {
    q: "When should warranty coverage or a CPSC recall override Weibull NPC math?",
    a: "Active manufacturer or extended warranties and open CPSC SaferProducts.gov safety recalls always take precedence over economic modeling because the manufacturer typically covers the repair or replacement at zero out-of-pocket cost.",
  },
]

const ld = graphLd(
  organizationLd(),
  websiteLd(),
  articleLd({
    url: PAGE_PATH,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    dateModified: "2026-12-13",
  }),
  breadcrumbLd([
    { name: "Home", href: "/" },
    { name: "50% Rule vs. Weibull NPC Math", href: PAGE_PATH },
  ]),
  faqLd(VS_FAQS),
)

export default function FiftyPercentRuleVsWeibullNpcPage() {
  return (
    <article id="50-percent-appliance-rule-vs-weibull-npc-math">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }}
      />

      <header className="border-b border-(--color-line) bg-(--color-surface) py-10 lg:py-14">
        <Container>
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1 text-(length:--text-xs) text-(--color-muted)">
              <li className="flex items-center gap-1">
                <Link href="/" className="transition-colors hover:text-(--color-ink)">
                  Home
                </Link>
              </li>
              <li className="flex items-center gap-1">
                <span aria-hidden className="select-none text-(--color-line-strong)">
                  /
                </span>
                <span aria-current="page" className="text-(--color-ink)">
                  50% Rule vs. Weibull NPC Math
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-[68ch]">
            <p className="text-(length:--text-xs) font-semibold uppercase tracking-[0.14em] text-(--color-brand-ink)">
              Methodology comparison
            </p>
            <h1 className="mt-2 text-balance text-(length:--text-4xl) font-semibold leading-[1.12] tracking-[-0.02em] text-(--color-ink)">
              {PAGE_TITLE}
            </h1>
            <p className="mt-3 text-(length:--text-xs) text-(--color-muted) tabular-nums">
              Last updated: 2026-12-13 · Verified against BLS OEWS 49-9031 Home
              Appliance Repairers wages and U.S. EIA Electric Power Monthly (18.17 ¢/kWh).
            </p>

            <p className="aeo-bluf mt-5 text-pretty text-(length:--text-lg) leading-relaxed text-(--color-body)">
              The generic 50% appliance repair rule frequently misclassifies mid-life
              repairs because it ignores non-linear wear-out risk, brand tier
              longevity, regional technician wages, and utility efficiency losses.
              Weibull Net Present Cost (NPC) math evaluates discounted 10-year
              repair versus replacement cash flows using BLS OEWS 49-9031 metro
              labor benchmarks and U.S. EIA residential electricity rates (18.17
              ¢/kWh national average) for a transparent, ad-free verdict.
            </p>

            <aside
              aria-label="Key facts"
              className="aeo-key-facts mt-6 rounded-(--radius-md) border border-(--color-line) bg-(--color-canvas) p-5"
            >
              <p className="text-(length:--text-2xs) font-semibold uppercase tracking-[0.12em] text-(--color-muted)">
                Key facts &amp; primary sources
              </p>
              <ul className="mt-3 flex flex-col gap-2.5 text-(length:--text-sm) leading-relaxed text-(--color-body)">
                {KEY_FACTS.map((fact) => (
                  <li key={fact.label}>
                    <strong className="font-semibold text-(--color-ink)">
                      {fact.label}:
                    </strong>{" "}
                    {fact.text}{" "}
                    <a
                      href={fact.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-(--color-brand-ink) underline decoration-(--color-line-strong) underline-offset-2 hover:text-(--color-brand)"
                    >
                      {fact.sourceLabel}
                    </a>
                    .
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </Container>
      </header>

      <Container>
        <div className="mx-auto flex max-w-[78ch] flex-col gap-16 py-12 pb-24">
          <section id="rule-vs-weibull-comparison" className="scroll-mt-24">
            <h2 className="text-(length:--text-2xl) font-semibold text-(--color-ink)">
              Side-by-side: 50% repair rule vs. Weibull NPC model
            </h2>
            <p className="mt-3 text-pretty text-(length:--text-base) leading-relaxed text-(--color-body)">
              The 50% appliance repair rule applies a static threshold—replacing any
              unit past half its expected lifespan when a repair quote exceeds half
              the price of a new machine—whereas RepairOrReplace models conditional
              Weibull survival probability and discounted Net Present Cost over a
              shared horizon. Anchoring labor to{" "}
              <a
                href="https://www.bls.gov/oes/current/oes499031.htm"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-(--color-brand-ink) underline underline-offset-2"
              >
                BLS OEWS 49-9031
              </a>{" "}
              and electricity to the{" "}
              <a
                href="https://www.eia.gov/electricity/monthly/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-(--color-brand-ink) underline underline-offset-2"
              >
                U.S. EIA Electric Power Monthly
              </a>{" "}
              (18.17 ¢/kWh average) resolves edge cases the 50% rule misses.
            </p>

            <TableWrapper
              aria-label="50% appliance repair rule compared to Weibull Net Present Cost model"
              className="mt-6"
            >
              <Table>
                <caption className="border-b border-(--color-line) bg-(--color-surface-2) px-4 py-3 text-left text-(length:--text-xs) font-semibold text-(--color-ink)">
                  Comparison of the generic 50% appliance repair rule vs.
                  RepairOrReplace Weibull Net Present Cost (NPC) model
                </caption>
                <thead>
                  <tr>
                    <Th>Factor</Th>
                    <Th>Generic 50% Rule</Th>
                    <Th>Weibull NPC Model (RepairOrReplace)</Th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.dimension}>
                      <Td className="font-medium text-(--color-ink)">
                        {row.dimension}
                      </Td>
                      <Td>{row.fiftyPct}</Td>
                      <Td>{row.weibullNpc}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableWrapper>
          </section>

          <section id="where-the-50-percent-rule-breaks" className="scroll-mt-24">
            <h2 className="text-(length:--text-2xl) font-semibold text-(--color-ink)">
              Three scenarios where the 50% rule gives the wrong answer
            </h2>
            <p className="mt-3 text-pretty text-(length:--text-base) leading-relaxed text-(--color-body)">
              Flat percentage heuristics systematically misfire whenever operating
              energy costs, metro repair wages, or brand-tier survival curves
              diverge from national averages. Because a 12-year-old refrigerator in
              a high-rate state burns far more electricity than a new ENERGY STAR
              unit—and because premium built-in units follow flatter Weibull
              wear-out curves than budget machines—a single 50% line pushes
              homeowners toward costly mistakes in both directions.
            </p>
            <ul className="mt-5 flex flex-col gap-3 text-(length:--text-sm) leading-relaxed text-(--color-body)">
              <li>
                <strong className="font-semibold text-(--color-ink)">
                  High-electricity states:
                </strong>{" "}
                While the U.S. EIA residential average sits at 18.17 ¢/kWh, states
                such as New York (26.49 ¢/kWh) and California (31 ¢/kWh) make
                keeping an aging compressor or HVAC unit substantially more
                expensive even when the repair quote sits below 40% of replacement
                price.
              </li>
              <li>
                <strong className="font-semibold text-(--color-ink)">
                  Metro wage dispersion (BLS OEWS 49-9031):
                </strong>{" "}
                Technician mean wages span from roughly $22.40/hr in Nashville to
                over $30.90/hr in San Francisco, meaning an identical $380 repair
                invoice signals a fair market quote in one city and an outlier
                markup in another.
              </li>
              <li>
                <strong className="font-semibold text-(--color-ink)">
                  Brand-tier Weibull wear-out:
                </strong>{" "}
                A 6-year-old premium refrigerator still carries high conditional
                survival probability, whereas a 6-year-old budget dishwasher faces
                a steep secondary failure hazard that wipes out short-term repair
                savings.
              </li>
            </ul>
          </section>

          <section id="when-to-use-weibull-vs-50-percent-rule" className="scroll-mt-24">
            <h2 className="text-(length:--text-2xl) font-semibold text-(--color-ink)">
              Recommended, If… choosing the right decision check
            </h2>
            <p className="mt-3 text-pretty text-(length:--text-base) leading-relaxed text-(--color-body)">
              Homeowners should use RepairOrReplace&apos;s deterministic Weibull
              NPC calculator whenever an out-of-warranty repair quote is material
              and the appliance sits in the middle of its expected service life.
              Conversely, active warranties, open CPSC recalls, and hazardous gas
              or high-voltage faults require administrative or licensed-safety
              action before any dollar-for-dollar comparison matters.
            </p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) p-5">
                <h3 className="text-(length:--text-base) font-semibold text-(--color-repair-ink)">
                  Use Weibull NPC math if…
                </h3>
                <ul className="mt-3 flex flex-col gap-2 text-(length:--text-sm) leading-relaxed text-(--color-body)">
                  <li>Your unit is out of warranty and you hold a real repair quote.</li>
                  <li>Repair cost lands between 20% and 65% of a replacement unit.</li>
                  <li>Your local utility tariff differs from the 18.17 ¢/kWh U.S. mean.</li>
                  <li>You want a 100% ad-free, lead-wall-free financial verdict.</li>
                </ul>
              </div>
              <div className="rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) p-5">
                <h3 className="text-(length:--text-base) font-semibold text-(--color-replace-ink)">
                  Skip straight to warranty or recall checks if…
                </h3>
                <ul className="mt-3 flex flex-col gap-2 text-(length:--text-sm) leading-relaxed text-(--color-body)">
                  <li>Manufacturer or extended warranty still covers parts and labor.</li>
                  <li>Your 12–14 digit UPC matches an open CPSC safety recall.</li>
                  <li>The unit has a gas leak, sealed refrigerant fault, or burn damage.</li>
                  <li>The quote looks predatory—get a second local estimate first.</li>
                </ul>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href="/#calculator-heading"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Run the Weibull NPC calculator
              </Link>
              <Link
                href="/methodology"
                className="text-(length:--text-sm) font-medium text-(--color-brand) underline decoration-1 underline-offset-2 hover:text-(--color-brand-strong)"
              >
                Inspect every data source →
              </Link>
            </div>
          </section>

          <section id="comparison-faq" className="scroll-mt-24">
            <h2 className="text-(length:--text-2xl) font-semibold text-(--color-ink)">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-pretty text-(length:--text-base) leading-relaxed text-(--color-body)">
              These direct answers clarify how Weibull Net Present Cost modeling
              differs from the 50% appliance repair rule, why BLS OEWS 49-9031
              wages and U.S. EIA 18.17 ¢/kWh electricity rates alter break-even
              math, and when warranty or CPSC recall coverage supersedes cost
              modeling.
            </p>

            <div className="mt-6 space-y-3">
              {VS_FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 p-4 text-(length:--text-sm) font-semibold text-(--color-ink)">
                    {faq.q}
                    <span
                      aria-hidden
                      className="shrink-0 text-(length:--text-lg) text-(--color-muted) transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="border-t border-(--color-line) p-4 pt-3">
                    <p className="text-(length:--text-sm) leading-relaxed text-(--color-body)">
                      {faq.a}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </section>
        </div>
      </Container>
    </article>
  )
}
