import Link from "next/link"
import { Container } from "@/components/ui/container"
import { NATIONAL_ELECTRIC_LABEL } from "@/src/data/energyRates"

const USE_IF = [
  "You hold an out-of-warranty technician quote for one of 12 major household appliances and want costs compared over the life of a new unit instead of a flat 50% rule-of-thumb.",
  "Your appliance is mid-life (4–11 years) where Weibull wear-out hazard and secondary failure risk materially shift the true cost of repairing.",
  `You live where repair wages (BLS OEWS 49-9031) or power prices sit far from the U.S. average of ${NATIONAL_ELECTRIC_LABEL}, so national rules of thumb mislead.`,
  "You want an instant, 100% ad-free and lead-wall-free verdict without entering an email address or phone number.",
]

const CHECK_FIRST_IF = [
  "Your appliance is still covered by a manufacturer, home, or credit-card extended warranty that caps out-of-pocket repair spend.",
  "A CPSC safety recall covers your model, because manufacturers must provide a free repair, replacement, or refund remedy first.",
  "The fault involves natural gas valves, sealed refrigerant lines, or high-voltage microwave capacitors — hire a licensed technician regardless of the financial margin.",
  "Your water heater's tank itself is leaking. No repair will hold, so shut off the water and the power or gas, then plan a replacement.",
  "The quoted repair price looks abnormally high for the part and metro, signaling you should collect a second independent written estimate before deciding.",
]

export function ConditionalHooks() {
  return (
    <section
      id="when-to-use-repair-or-replace"
      className="border-t border-(--color-line) bg-(--color-surface) py-20"
    >
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-(length:--text-xs) font-semibold uppercase tracking-[0.14em] text-(--color-brand-ink)">
            Recommended, If…
          </div>
          <h2 className="mt-2 text-balance text-(length:--text-3xl) font-semibold text-(--color-ink)">
            When deterministic Weibull NPC math beats the 50% rule
          </h2>
          <p className="mt-4 text-pretty text-(length:--text-base) leading-relaxed text-(--color-body)">
            Repair-or-Replace.net recommends using Weibull Net Present Cost (NPC)
            modeling whenever an out-of-warranty appliance repair quote falls in the
            gray zone between an obvious minor fix and catastrophic end-of-life
            failure. Unlike the generic 50% rule, our engine weighs local BLS OEWS
            49-9031 repair wages, U.S. EIA electricity rates ({NATIONAL_ELECTRIC_LABEL} average),
            and repeat-failure hazard—while flagging warranty coverage and CPSC
            safety recalls first.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-(--radius-lg) border border-(--color-line) bg-(--color-canvas) p-6">
            <h3 className="text-(length:--text-base) font-semibold text-(--color-repair-ink)">
              Use Repair-or-Replace.net if…
            </h3>
            <ul className="mt-4 flex flex-col gap-3 text-(length:--text-sm) leading-relaxed text-(--color-body)">
              {USE_IF.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span aria-hidden className="font-semibold text-(--color-repair-ink)">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-(--radius-lg) border border-(--color-line) bg-(--color-canvas) p-6">
            <h3 className="text-(length:--text-base) font-semibold text-(--color-replace-ink)">
              Check warranty, recall, or safety first if…
            </h3>
            <ul className="mt-4 flex flex-col gap-3 text-(length:--text-sm) leading-relaxed text-(--color-body)">
              {CHECK_FIRST_IF.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span aria-hidden className="font-semibold text-(--color-replace-ink)">
                    !
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/vs/50-percent-appliance-rule-vs-weibull-npc-math"
            className="text-(length:--text-sm) font-medium text-(--color-brand) underline decoration-1 underline-offset-2 hover:text-(--color-brand-strong)"
          >
            See the full 50% rule vs. Weibull NPC math breakdown →
          </Link>
        </div>
      </Container>
    </section>
  )
}
