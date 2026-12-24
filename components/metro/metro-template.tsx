/**
 * MetroTemplate — shared RSC layout for every metro labor-cost page.
 *
 * Sections:
 * 1. PageHero (breadcrumb · eyebrow · h1 · lede · multiplier dial)
 * 2. Rate stat banner
 * 3. Localized cost table (repair jobs linked to their guide pages)
 * 4. FAQ (4 questions anchored in the metro's own numbers)
 * 5. Sibling-metro chips (never self-linking)
 * 6. CTA band
 */

import * as React from "react"
import Link from "next/link"
import { Container } from "@/components/ui/container"
import { PageHero } from "@/components/site/page-hero"
import { MultiplierDial } from "@/components/metro/multiplier-dial"
import { TableWrapper, Th, Td } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { fmtUSD } from "@/lib/result"
import { WAGE_RELEASE, WAGE_SOURCE_URL } from "@/src/data/laborRates"
import type { MetroData } from "@/lib/page-data"

interface MetroTemplateProps {
  data: MetroData
}

export function MetroTemplate({ data }: MetroTemplateProps) {
  const {
    slug,
    name,
    rate,
    multiplier,
    nationalMean,
    costRows,
    faqs,
    siblings,
  } = data

  const pctDiff = ((multiplier - 1) * 100).toFixed(0)
  const aboveBelow = multiplier >= 1 ? "above" : "below"
  const shortName = name.split(",")[0]

  const comparison =
    Number(pctDiff) === 0
      ? "about the same as"
      : `${Math.abs(Number(pctDiff))}% ${aboveBelow}`
  const lede = `Appliance repair technicians in the ${shortName} metro area earn a mean $${rate.toFixed(2)}/hr (BLS OEWS 49-9031, ${WAGE_RELEASE}), ${comparison} the national mean of $${nationalMean.toFixed(2)}/hr. The repair costs on this page are our estimates, adjusted by that wage.`

  return (
    <>
      {/* 1. Hero */}
      <PageHero
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Local costs", href: "/local-costs" },
          { label: shortName },
        ]}
        eyebrow="Local labor costs"
        heading={`Appliance repair costs in ${shortName}`}
        lede={lede}
        provenanceLine={`BLS OEWS 49-9031 · ${WAGE_RELEASE} mean hourly wage · Data reviewed December 24, 2026`}
        illustration={
          <MultiplierDial multiplier={multiplier} metroName={name} />
        }
      />

      <Container className="py-16">
        <div className="mx-auto flex max-w-[72ch] flex-col gap-16">

          {/* 2. Rate stat banner */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[
              { label: "Mean hourly wage", value: `$${rate.toFixed(2)}` },
              { label: "vs. national mean", value: `${Number(pctDiff) > 0 ? "+" : ""}${Number(pctDiff)}%` },
              { label: "National mean", value: `$${nationalMean.toFixed(2)}` },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) px-1 py-4 sm:px-4 text-center"
              >
                <div className="readout text-(length:--text-lg) sm:text-(length:--text-2xl) font-semibold text-(--color-ink)">
                  {value}
                </div>
                <div className="mt-1 text-(length:--text-xs) text-(--color-muted)">{label}</div>
              </div>
            ))}
          </div>

          <p className="-mt-12 text-(length:--text-xs) text-(--color-muted)">
            Source:{" "}
            <a
              href={WAGE_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-(--color-brand) underline underline-offset-2"
            >
              U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics, {WAGE_RELEASE}
            </a>
          </p>

          {/* 3. Localized cost table */}
          <section aria-labelledby={`${slug}-costs-heading`}>
            <h2
              id={`${slug}-costs-heading`}
              className="mb-4 text-(length:--text-xl) font-semibold text-(--color-ink)"
            >
              Typical repair costs in {shortName}
            </h2>
            <p className="mb-4 text-(length:--text-sm) text-(--color-muted)">
              Calculated by applying the {shortName} labor multiplier ({multiplier.toFixed(2)}×) to
              national baseline cost ranges. Enter your actual quote in the{" "}
              <Link href="/" className="underline decoration-(--color-line) underline-offset-2 hover:decoration-(--color-ink)">
                calculator
              </Link>{" "}
              for a personalized net-present-cost analysis.
            </p>
            <TableWrapper aria-label={`Typical appliance repair costs in ${shortName}`}>
              <table className="w-full text-(length:--text-sm)">
                <thead>
                  <tr>
                    <Th>Repair</Th>
                    <Th align="right">Estimated range</Th>
                    <Th>Guide</Th>
                  </tr>
                </thead>
                <tbody>
                  {/* Keyed on guide + repair, not guideSlug alone: several guides
                      contribute more than one row (two refrigerator jobs, two
                      washer jobs), so the slug on its own is not unique. */}
                  {costRows.map((row) => (
                    <tr key={`${row.guideSlug}-${row.repair}`} className="border-t border-(--color-line)">
                      <Td>{row.repair}</Td>
                      <Td align="right" className="readout whitespace-nowrap">
                        {fmtUSD(row.low)}–{fmtUSD(row.high)}
                      </Td>
                      <Td>
                        <Link
                          href={`/cost-guides/${row.guideSlug}`}
                          className="text-(--color-brand) underline decoration-(--color-line) underline-offset-2 hover:decoration-(--color-brand)"
                        >
                          Full guide ↗
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrapper>
          </section>

          {/* 4. FAQ */}
          <section aria-labelledby={`${slug}-faq-heading`}>
            <h2
              id={`${slug}-faq-heading`}
              className="mb-6 text-(length:--text-xl) font-semibold text-(--color-ink)"
            >
              Frequently asked questions
            </h2>
            <div className="flex flex-col divide-y divide-(--color-line) rounded-(--radius-lg) border border-(--color-line)">
              {faqs.map((faq, i) => (
                <details key={i} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                    <span className="text-(length:--text-sm) font-medium text-(--color-ink)">{faq.q}</span>
                    <span aria-hidden className="shrink-0 text-(--color-muted) transition-transform group-open:rotate-180">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </summary>
                  {/* The <div> is load-bearing: the print stylesheet forces
                      collapsed disclosures open via `details > div`. */}
                  <div>
                    <p className="mt-3 text-(length:--text-sm) leading-relaxed text-(--color-muted)">{faq.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* 5. Sibling-metro chips */}
          <section aria-labelledby={`${slug}-markets-heading`}>
            <h2
              id={`${slug}-markets-heading`}
              className="mb-4 text-(length:--text-xl) font-semibold text-(--color-ink)"
            >
              Other markets
            </h2>
            <nav aria-label="Other metro labor-cost pages">
              <ul className="flex flex-wrap gap-2">
                {siblings.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/local-costs/${s.slug}`}
                      className="inline-flex items-center rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) px-3 py-1.5 text-(length:--text-sm) text-(--color-ink) transition-colors hover:border-(--color-brand) hover:text-(--color-brand)"
                    >
                      {s.name.split(",")[0]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </section>

          {/* 6. CTA band */}
          <section
            aria-labelledby={`${slug}-cta-heading`}
            className="-mx-4 rounded-(--radius-lg) bg-(--color-surface-2) px-4 py-8 sm:mx-0"
          >
            <h2
              id={`${slug}-cta-heading`}
              className="mb-2 text-(length:--text-xl) font-semibold text-(--color-ink)"
            >
              Get your personalized verdict
            </h2>
            <p className="mb-5 max-w-[52ch] text-(length:--text-sm) text-(--color-muted)">
              Enter your actual quote and the calculator applies the {shortName} labor rate,
              net-present-cost math, and remaining useful life to give you a specific repair-or-replace recommendation.
            </p>
            <Link href="/">
              <Button size="sm">Run the calculator</Button>
            </Link>
          </section>

        </div>
      </Container>
    </>
  )
}
