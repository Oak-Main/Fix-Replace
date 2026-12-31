import type { Metadata } from "next"
import { PageHero } from "@/components/site/page-hero"
import { Container } from "@/components/ui/container"
import { breadcrumbLd, organizationLd, websiteLd, graphLd, jsonLdScript } from "@/lib/json-ld"
import { SITE_URL, ogImageUrl } from "@/lib/site"
import { DEFAULT_DISCOUNT_RATE } from "@/src/core/decision"
import {
  ELECTRIC_RATE_PERIOD,
  GAS_RATE_PERIOD,
  NATIONAL_ELECTRIC_LABEL,
  NATIONAL_GAS_RATE,
} from "@/src/data/energyRates"
import { HORIZON_LABEL, LAST_UPDATED_LONG, METRO_COUNT } from "@/src/data/published"

const DISCOUNT = `${DEFAULT_DISCOUNT_RATE * 100}%`

export const metadata: Metadata = {
  title: "How RepairOrReplace Works — The Math Behind the Verdict",
  description:
    "Net-present cost, Weibull reliability, and BLS labor data combined into one honest repair-vs-replace answer. Read the formulas, assumptions, and data sources.",
  alternates: { canonical: `${SITE_URL}/how-it-works` },
  openGraph: {
    title: "How RepairOrReplace Works",
    description: "The net-present cost math, Weibull reliability model, and BLS data behind every verdict.",
    url: `${SITE_URL}/how-it-works`,
    images: [
      {
        url: ogImageUrl({
          type: "editorial",
          title: "How the math works",
          description: "Weibull survival curves, BLS labor rates and net-present cost behind every verdict.",
        }),
        width: 1200,
        height: 630,
        alt: "How RepairOrReplace works",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

const STEPS: { id: string; heading: string; body: string }[] = [
  {
    id: "inputs",
    heading: "Step 1 — You provide the basics",
    body: "Appliance type, rough age, and the repair price you were quoted. Brand tier, failed part and your area sharpen the estimate but are optional. Until you choose an area we use U.S. averages.",
  },
  {
    id: "weibull",
    heading: "Step 2 — How long the old one may last",
    body: "For each appliance and brand tier we use a typical lifespan range. We read it as the middle half of units: a quarter fail before the low end and a quarter outlast the high end. A two-parameter Weibull curve, S(t) = exp(−(t/η)^β), is drawn through those two points. It gives the life your unit probably has left at its age, and the chance of another failure in the next two years. The ranges are our own estimates, not a survey.",
  },
  {
    id: "npc",
    heading: "Step 3 — The cost of each path",
    body: `Both paths are added up over the expected life of a new unit: ${HORIZON_LABEL}, depending on the appliance and brand tier. Replacing now counts the new unit, delivery, installation, removal of the old one, and its energy. Repairing counts your quote, the chance and price of another repair, the old unit's energy, and a replacement when it wears out, less the value left in that replacement at the end. Future costs are discounted at ${DISCOUNT} a year. The cheaper path is the verdict.`,
  },
  {
    id: "energy",
    heading: "Step 4 — Energy",
    body: `We estimate what your unit uses from its type and the year it was made, and compare it with a new one. The new unit is assumed to be ENERGY STAR unless you switch that off. Energy is priced at your state's average, or the U.S. average of ${NATIONAL_ELECTRIC_LABEL} for electricity (${ELECTRIC_RATE_PERIOD}) and $${NATIONAL_GAS_RATE.toFixed(2)} a therm for natural gas (${GAS_RATE_PERIOD}).`,
  },
  {
    id: "confidence",
    heading: "Step 5 — Confidence",
    body: "The score starts at 100. We take off 25 points if you don't know the failed part, 20 if there is no age, 10 if there is no area, 5 if we know your state but hold no local wage, and 10 if the quote is unusually high or low. If the quote is more than twice the top of our range for that repair, we withhold the verdict and suggest a second quote.",
  },
  {
    id: "exceptions",
    heading: "When cost doesn't decide",
    body: "A recall that matches your barcode or a warranty comes first, because someone else should pay. A water heater whose tank itself is leaking always gets “replace it”, because no repair will hold.",
  },
]

export default function HowItWorksPage() {
  const ld = graphLd(
    organizationLd(),
    websiteLd(),
    breadcrumbLd([{ name: "Home", href: "/" }, { name: "How it works", href: "/how-it-works" }]),
  )
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }} />
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "How it works" }]}
        eyebrow="Methodology"
        heading="How the math works"
        lede="The five deterministic steps behind every repair-or-replace verdict, in the exact order the calculator runs them, and which figures are our own estimates."
        provenanceLine={`Model reviewed ${LAST_UPDATED_LONG}`}
      />
      <Container>
        <div className="mx-auto max-w-[72ch] py-12 pb-24">
          <ol className="flex flex-col gap-12">
            {STEPS.map((step) => (
              <li key={step.id} id={step.id} className="scroll-mt-20">
                <h2 className="text-(length:--text-xl) font-semibold text-(--color-ink)">{step.heading}</h2>
                <p className="mt-3 text-(length:--text-base) leading-relaxed text-(--color-body)">{step.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 rounded-(--radius-lg) border border-(--color-line) bg-(--color-surface-2) px-6 py-8">
            <h2 className="text-(length:--text-lg) font-semibold text-(--color-ink)">Limits and assumptions</h2>
            <ul className="mt-4 flex flex-col gap-3 text-(length:--text-sm) leading-relaxed text-(--color-body)">
              <li>{`Repair wages are averages for ${METRO_COUNT} metro areas. Everywhere else uses the national average, so rural prices may differ.`}</li>
              <li>Lifespans, part costs, appliance prices and removal costs are our own estimates. Individual units vary widely with use and care.</li>
              <li>Energy use is for one common size of each appliance. Your model may use more or less.</li>
              <li>The chance of another failure comes from the lifespan curve, not from the condition of your unit.</li>
            </ul>
          </div>
        </div>
      </Container>
    </>
  )
}
