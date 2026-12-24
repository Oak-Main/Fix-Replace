import type { Metadata } from "next"
import { PageHero } from "@/components/site/page-hero"
import { Container } from "@/components/ui/container"
import { breadcrumbLd, organizationLd, websiteLd, graphLd, jsonLdScript } from "@/lib/json-ld"
import { SITE_URL, ogImageUrl } from "@/lib/site"

export const metadata: Metadata = {
  title: "Data Sources & Methodology — RepairOrReplace",
  description:
    "Every data source, update schedule, and assumption behind RepairOrReplace. BLS OEWS, EIA RECS, NAHB, InterNACHI, CPSC — all cited with direct links.",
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
          description: "BLS, EIA, NAHB, InterNACHI and CPSC — every input cited and dated.",
        }),
        width: 1200,
        height: 630,
        alt: "RepairOrReplace methodology and data sources",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

const SOURCES = [
  {
    label: "Appliance lifespans",
    source: "NAHB / Bank of America Home Equity Study",
    used: "Weibull scale (η) calibration; median expected life by category",
    updated: "Study vintage 2007; corroborated against InterNACHI 2023",
    link: "https://www.nahb.org/advocacy/industry-news/2007/10/Study-Examines-How-Long-Building-Products-Last",
  },
  {
    label: "Inspection benchmarks",
    source: "InterNACHI Standards of Practice",
    used: "Cross-check on NAHB lifespans; failure-mode catalogue",
    updated: "Reviewed 2023",
    link: "https://www.internachi.org/training/articles/appliance-life-expectancy/",
  },
  {
    label: "Labor wages",
    source: "BLS Occupational Employment and Wage Statistics (OEWS) SOC 49-9031",
    used: "National mean $26.94/hr; published metro means for 22 markets",
    updated: "May 2025 release, read December 24, 2026",
    link: "https://www.bls.gov/oes/tables.htm",
  },
  {
    label: "Residential electricity & gas rates",
    source: "EIA Residential Energy Consumption Survey (RECS) + Form EIA-861",
    used: "Annual energy spend per appliance; per-state electricity and gas rates",
    updated: "RECS 2020; Form EIA-861 2022",
    link: "https://www.eia.gov/consumption/residential/",
  },
  {
    label: "Replacement cost indices",
    source: "BLS Consumer Price Index — Household appliances (series CUUR0000SEHG)",
    used: "Nominal replacement cost by appliance category, adjusted for inflation",
    updated: "Through April 2026",
    link: "https://data.bls.gov/timeseries/CUUR0000SEHG",
  },
  {
    label: "Recall data",
    source: "CPSC SaferProducts.gov / Recalls.gov API",
    used: "Barcode (UPC) lookup when you enter one. Many recalls list only model numbers, so no match is not an all-clear",
    updated: "Live — queried at request time",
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
        lede="The sources behind the calculator, and which figures are our own estimates."
        provenanceLine="Last reviewed December 24, 2026"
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
                      <a href={row.link} className="text-(--color-brand) underline decoration-1 underline-offset-2 hover:text-(--color-brand-strong)" target="_blank" rel="noopener noreferrer">
                        {row.source}
                      </a>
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
                  <a href={row.link} className="text-(--color-brand) underline" target="_blank" rel="noopener noreferrer">{row.source}</a>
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
