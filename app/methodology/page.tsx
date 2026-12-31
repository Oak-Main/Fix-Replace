import type { Metadata } from "next"
import { PageHero } from "@/components/site/page-hero"
import { Container } from "@/components/ui/container"
import { breadcrumbLd, organizationLd, websiteLd, graphLd, jsonLdScript } from "@/lib/json-ld"
import { SITE_URL, ogImageUrl } from "@/lib/site"
import {
  ELECTRIC_RATE_PERIOD,
  ELECTRIC_RATE_URL,
  GAS_RATE_PERIOD,
  GAS_RATE_URL,
  NATIONAL_ELECTRIC_LABEL,
  NATIONAL_GAS_RATE,
  THERMS_PER_MCF,
} from "@/src/data/energyRates"
import { LAST_UPDATED_LONG, LIFESPAN_SOURCE, LIFESPAN_SOURCE_URL } from "@/src/data/published"

export const metadata: Metadata = {
  title: "Data Sources & Methodology — RepairOrReplace",
  description:
    "Every data source, update schedule, and assumption behind RepairOrReplace. BLS, EIA, InterNACHI and CPSC, with direct links, and which figures are our own estimates.",
  alternates: { canonical: `${SITE_URL}/methodology` },
  openGraph: {
    title: "Data Sources & Methodology",
    description: "Full source table and update schedule for every data input used in the repair-vs-replace calculator.",
    url: `${SITE_URL}/methodology`,
    images: [
      {
        url: ogImageUrl({
          type: "editorial",
          title: "Where every number comes from",
          description: "BLS, EIA, InterNACHI and CPSC, plus our own estimates, each dated.",
        }),
        width: 1200,
        height: 630,
        alt: "RepairOrReplace methodology and data sources",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

const SOURCES: { label: string; source: string; used: string; updated: string; link?: string }[] = [
  {
    label: "Appliance lifespans",
    source: LIFESPAN_SOURCE,
    used: "Our lifespan ranges by brand tier are our own estimates, checked against this chart. Our mid-range figures run longer than it for refrigerators, dishwashers and central air, which leans those verdicts toward repair",
    updated: "Read December 24, 2026",
    link: LIFESPAN_SOURCE_URL,
  },
  {
    label: "Labor wages",
    source: "BLS Occupational Employment and Wage Statistics (OEWS) SOC 49-9031",
    used: "National mean $26.94/hr; published metro means for 22 markets",
    updated: "May 2025 release, read December 24, 2026",
    link: "https://www.bls.gov/oes/tables.htm",
  },
  {
    label: "Electricity prices",
    source: "EIA Electric Power Monthly, table 5.6.B",
    used: `Average home price in each state and D.C.; ${NATIONAL_ELECTRIC_LABEL} nationally`,
    updated: `${ELECTRIC_RATE_PERIOD}, preliminary; released December 22, 2026`,
    link: ELECTRIC_RATE_URL,
  },
  {
    label: "Natural gas prices",
    source: "EIA Natural Gas Prices, residential",
    used: `Average home price in each state and D.C., converted at EIA's ${THERMS_PER_MCF} therms per thousand cubic feet; $${NATIONAL_GAS_RATE.toFixed(2)} a therm nationally`,
    updated: `${GAS_RATE_PERIOD} annual average; released November 30, 2026`,
    link: GAS_RATE_URL,
  },
  {
    label: "Repair, new-unit and removal prices",
    source: "Our own estimates",
    used: "Fixed figures in the calculator, not a price feed. Repair labor is adjusted by the local wage. Get real quotes before you decide",
    updated: "Reviewed December 24, 2026",
  },
  {
    label: "Recall data",
    source: "CPSC SaferProducts.gov",
    used: "Barcode lookup, and a search of recall notices by brand and model. Only a barcode match changes the verdict. No match is not an all-clear",
    updated: "Barcode live; notices refreshed daily",
    link: "https://www.saferproducts.gov/",
  },
  {
    label: "Energy use of your current unit",
    source: "Federal efficiency standards, 10 CFR 430.32",
    used: "Refrigerators, dryers and dishwashers are charged the federal limit in force when they were made, for one common size. Central air and water heaters are scaled by the change in the standard. Washers, ranges, ovens and microwaves are our estimates",
    updated: "Read December 24, 2026",
    link: "https://www.law.cornell.edu/cfr/text/10/430.32",
  },
  {
    label: "Energy use of a new unit",
    source: "EPA ENERGY STAR certification criteria",
    used: "Minimum criteria for refrigerators, dryers, dishwashers and central air; other types are our estimates",
    updated: "Read December 24, 2026",
    link: "https://www.energystar.gov/products",
  },
]

export default function MethodologyPage() {
  const ld = graphLd(
    organizationLd(),
    websiteLd(),
    breadcrumbLd([{ name: "Home", href: "/" }, { name: "Methodology", href: "/methodology" }]),
  )
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }} />
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Methodology" }]}
        eyebrow="Data sources"
        heading="Where every number comes from"
        lede="Every primary federal data source behind the RepairOrReplace net-present-cost calculator, how often each dataset is refreshed, and which lifespan figures are our own estimates."
        provenanceLine={`Last reviewed ${LAST_UPDATED_LONG}`}
      />
      <Container>
        <div className="py-12 pb-24">
          {/* Responsive source table: stacks below 700 px */}
          <div className="hidden overflow-x-auto min-[700px]:block">
            <table className="w-full min-w-[600px] border-collapse text-(length:--text-sm)">
              <thead>
                <tr className="border-b border-(--color-line) text-left text-(length:--text-xs) font-semibold uppercase tracking-[0.1em] text-(--color-muted)">
                  <th className="pb-3 pr-6">What it powers</th>
                  <th className="pb-3 pr-6">Source</th>
                  <th className="pb-3 pr-6">Used for</th>
                  <th className="pb-3">Updated</th>
                </tr>
              </thead>
              <tbody>
                {SOURCES.map((row) => (
                  <tr key={row.label} className="border-b border-(--color-line) align-top">
                    <td className="py-4 pr-6 font-medium text-(--color-ink)">{row.label}</td>
                    <td className="py-4 pr-6 text-(--color-body)">
                      {row.link ? (
<a href={row.link} className="text-(--color-brand) underline decoration-1 underline-offset-2 hover:text-(--color-brand-strong)" target="_blank" rel="noopener noreferrer">
                        {row.source}
                      </a>
) : (
row.source
)}
                    </td>
                    <td className="py-4 pr-6 text-(--color-body)">{row.used}</td>
                    <td className="py-4 text-(--color-muted)">{row.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Stacked version visible only below 700 px */}
          <dl className="mt-0 flex flex-col gap-6 min-[700px]:hidden">
            {SOURCES.map((row) => (
              <div key={row.label} className="rounded-(--radius-lg) border border-(--color-line) bg-(--color-surface) p-4">
                <dt className="font-semibold text-(--color-ink)">{row.label}</dt>
                <dd className="mt-1 text-(length:--text-sm) text-(--color-body)">
                  {row.link ? (
<a href={row.link} className="text-(--color-brand) underline" target="_blank" rel="noopener noreferrer">{row.source}</a>
) : (
row.source
)}
                </dd>
                <dd className="mt-1 text-(length:--text-xs) text-(--color-muted)">{row.used}</dd>
                <dd className="mt-1 text-(length:--text-xs) text-(--color-muted)">{row.updated}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </>
  )
}
