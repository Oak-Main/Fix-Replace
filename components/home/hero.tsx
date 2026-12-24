import Link from "next/link"
import { Pill } from "@/components/ui/pill"

const STATS = [
  { value: "12", unit: "major appliance types" },
  { value: "22", unit: "metro labor markets" },
  { value: "<60s", unit: "to a verdict" },
]

const KEY_FACTS = [
  {
    label: "BLS OEWS 49-9031 labor",
    detail: "Regional repair labor multipliers map 22 U.S. metro markets to Home Appliance Repairers wage data.",
    sourceLabel: "BLS OEWS 49-9031",
    href: "https://www.bls.gov/oes/tables.htm",
  },
  {
    label: "U.S. EIA 18.17 ¢/kWh",
    detail: "Replacement energy savings benchmark against the U.S. residential electricity average and state utility rates.",
    sourceLabel: "U.S. EIA Electric Power Monthly",
    href: "https://www.eia.gov/electricity/monthly/",
  },
  {
    label: "Weibull survival curves",
    detail: "Remaining useful life models wear-out hazard from NAHB and InterNACHI lifespan medians.",
    sourceLabel: "NAHB Lifespan Study",
    href: "https://www.nahb.org/advocacy/industry-news/2007/10/Study-Examines-How-Long-Building-Products-Last",
  },
  {
    label: "Live CPSC recall check",
    detail: "Optional 12–14 digit UPC lookups look for a match in the federal recall database. Many recalls list only model numbers.",
    sourceLabel: "CPSC SaferProducts.gov",
    href: "https://www.saferproducts.gov/",
  },
]

export function Hero() {
  return (
    <header className="flex max-w-[54ch] flex-col">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-(length:--text-xs)">
        <span className="font-semibold uppercase tracking-[0.14em] text-(--color-brand-ink)">
          Free appliance decision tool
        </span>
        <span className="text-(--color-muted) tabular-nums">
          Last updated: 2026-12-24 · Calibrated to BLS OEWS 49-9031 &amp; U.S. EIA (18.17 ¢/kWh)
        </span>
      </div>

      <h1 className="mt-3 text-balance">
        <span className="block text-(length:--text-xl) font-semibold tracking-[-0.01em]">
          <span className="text-(--color-repair-ink)">Repair it</span>
          <span className="text-(--color-muted)"> or </span>
          <span className="text-(--color-replace-ink)">replace it?</span>
        </span>
        <span className="mt-1 block text-(length:--text-4xl) text-(--color-ink)">
          Get a straight answer.
        </span>
      </h1>

      <p className="aeo-bluf mt-5 text-pretty text-(length:--text-lg) leading-relaxed text-(--color-body)">
        RepairOrReplace calculates whether repairing or replacing a broken household
        appliance costs less over a 10-year horizon using Weibull survival
        probability, Net Present Cost (NPC) math, localized BLS OEWS 49-9031 labor
        benchmarks, and U.S. EIA residential electricity data (18.17 ¢/kWh national
        average). Enter your appliance, age, and quote for an instant verdict — no
        guesswork, no ads, and no lead-capture wall.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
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
    </header>
  )
}
