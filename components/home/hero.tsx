import Link from "next/link"
import { Pill } from "@/components/ui/pill"
import {
  ELECTRIC_RATE_PERIOD,
  ELECTRIC_RATE_URL,
  NATIONAL_ELECTRIC_LABEL,
} from "@/src/data/energyRates"
import { WAGE_RELEASE, WAGE_SOURCE_URL } from "@/src/data/laborRates"
import {
  HORIZON_LABEL,
  LAST_UPDATED,
  LIFESPAN_SOURCE,
  LIFESPAN_SOURCE_URL,
  METRO_COUNT,
  NATIONAL_WAGE_LABEL,
} from "@/src/data/published"

const STATS = [
  { value: "12", unit: "major appliance types" },
  { value: String(METRO_COUNT), unit: "metro labor markets" },
  { value: "51", unit: "state and D.C. energy prices" },
]

const KEY_FACTS = [
  {
    label: "Repair wages",
    detail: `Repair costs are adjusted by home appliance repairers' pay (BLS OEWS 49-9031) in ${METRO_COUNT} U.S. metros. The national mean is ${NATIONAL_WAGE_LABEL} (${WAGE_RELEASE}).`,
    sourceLabel: "BLS OEWS 49-9031",
    href: WAGE_SOURCE_URL,
  },
  {
    label: "Energy prices",
    detail: `The U.S. residential average is ${NATIONAL_ELECTRIC_LABEL} (${ELECTRIC_RATE_PERIOD}). Pick an area and your state's average is used instead.`,
    sourceLabel: "U.S. EIA Electric Power Monthly",
    href: ELECTRIC_RATE_URL,
  },
  {
    label: "Lifespans",
    detail: `Costs are compared over the expected life of the new unit, ${HORIZON_LABEL} depending on type and brand tier. Lifespans are our estimates; compare them with the`,
    sourceLabel: LIFESPAN_SOURCE,
    href: LIFESPAN_SOURCE_URL,
  },
  {
    label: "Recalls",
    detail: "Add a brand and model, or a barcode, and we search federal recall notices. No match is never an all-clear.",
    sourceLabel: "CPSC SaferProducts.gov",
    href: "https://www.saferproducts.gov/",
  },
]

/** Above the form on every screen, so it stays short: one heading, one sentence. */
export function Hero() {
  return (
    <header className="flex max-w-[54ch] flex-col">
      <h1 className="text-balance">
        <span className="block text-(length:--text-xl) font-semibold tracking-[-0.01em]">
          <span className="text-(--color-repair-ink)">Repair it</span>
          <span className="text-(--color-muted)"> or </span>
          <span className="text-(--color-replace-ink)">replace it?</span>
        </span>
        <span className="mt-1 block text-(length:--text-2xl) text-(--color-ink) sm:text-(length:--text-4xl)">
          Get a straight answer.
        </span>
      </h1>

      <p
        data-aeo-answer="true"
        className="aeo-bluf mt-2 text-pretty text-(length:--text-base) leading-relaxed text-(--color-body) lg:mt-5 lg:text-(length:--text-lg)"
      >
        RepairOrReplace compares what fixing your broken appliance and buying a new one would each
        cost you over the new unit&apos;s expected life.
      </p>

      <p className="mt-1 text-(length:--text-xs) text-(--color-muted) tabular-nums lg:mt-3">
        {`Last updated: ${LAST_UPDATED}`}
      </p>
    </header>
  )
}

/** The sources behind the answer. After the form on phones. */
export function KeyFacts() {
  return (
    <div className="flex max-w-[54ch] flex-col">
      <div className="flex flex-wrap items-center gap-2.5">
        <Pill variant="repair" className="whitespace-nowrap">
          No sign-up
        </Pill>
        <Pill variant="brand" className="whitespace-nowrap">
          Free, no ads on your result
        </Pill>
        <Link
          href="/vs/50-percent-appliance-rule-vs-weibull-npc-math"
          className="text-(length:--text-xs) font-semibold text-(--color-brand-ink) underline decoration-(--color-line-strong) underline-offset-2 hover:text-(--color-brand) hover:decoration-(--color-brand)"
        >
          50% rule vs. Weibull NPC math →
        </Link>
      </div>

      <aside
        aria-label="Key facts"
        data-geo-provenance="true"
        className="aeo-key-facts mt-6 rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) p-4"
      >
        <p className="text-(length:--text-2xs) font-semibold uppercase tracking-[0.12em] text-(--color-muted)">
          Key facts &amp; primary benchmarks
        </p>
        <ul className="mt-2.5 flex flex-col gap-2 text-(length:--text-xs) leading-relaxed text-(--color-body)">
          {KEY_FACTS.map((fact) => (
            <li key={fact.label}>
              <strong className="font-semibold text-(--color-ink)">{fact.label}:</strong>{" "}
              {fact.detail}{" "}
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

      <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-(--color-line) pt-5">
        {STATS.map((s) => (
          <div key={s.unit} className="flex flex-col-reverse gap-1">
            <dt className="text-(length:--text-xs) leading-snug text-(--color-muted)">
              {s.unit}
            </dt>
            <dd className="readout text-(length:--text-3xl) font-semibold text-(--color-ink)">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
