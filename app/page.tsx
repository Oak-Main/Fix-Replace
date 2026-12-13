import { Container } from "@/components/ui/container"
import { Hero } from "@/components/home/hero"
import { WorkedExample } from "@/components/home/worked-example"
import { buildWorkedExamples } from "@/lib/worked-examples"
import { CalculatorExperience } from "@/components/home/calculator-experience"
import { ConditionalHooks } from "@/components/home/conditional-hooks"
import { HowItWorks } from "@/components/home/how-it-works"
import { TrustSection } from "@/components/home/trust-section"
import { FaqSection, FAQS } from "@/components/home/faq-section"
import { ConversionBand } from "@/components/home/conversion-band"
import { getCatalog } from "@/src/core/catalog"
import type { Catalog } from "@/lib/catalog"
import {
  graphLd,
  organizationLd,
  websiteLd,
  webApplicationLd,
  faqLd,
  jsonLdScript,
} from "@/lib/json-ld"

/**
 * The Organization (#organization), WebSite (#website), and WebApplication
 * (#calculator) nodes are published on the site root alongside FAQPage JSON-LD
 * derived directly from the visible FAQS array so structured data never drifts
 * from the rendered DOM.
 */
const ld = graphLd(
  organizationLd(),
  websiteLd(),
  webApplicationLd({ dateModified: "2026-12-13" }),
  faqLd(FAQS),
)

function buildInitialCatalog(): Catalog {
  const engine = getCatalog()
  return {
    categories: engine.categories.map((c) => ({
      id: c.id,
      label: c.label,
      fuelDependent: c.fuelDependent,
      defaultFuel: c.defaultFuel,
      components: c.components.map((comp) => ({
        id: comp.id,
        label: comp.label,
      })),
    })),
    tiers: engine.tiers.map((t) => ({ id: t.id, label: t.label })),
    metros: engine.metros.map((m) => ({ slug: m.slug, name: m.name })),
  }
}

export default async function HomePage() {
  // Built with the calculator's own engine so the cards and SSR form stay synchronized.
  const examples = await buildWorkedExamples()
  const initialCatalog = buildInitialCatalog()

  return (
    <article id="repair-or-replace-calculator">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }}
      />

      {/* Above the fold: the 3-second test. Hero left, calculator right. */}
      <Container className="py-10 lg:py-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Left column: freshness header, BLUF, key facts + worked example */}
          <div className="flex flex-col gap-8">
            <Hero />
            <WorkedExample examples={examples} />
          </div>

          {/* Right column: the WebMCP-annotated calculator (and verdict) */}
          <CalculatorExperience initialCatalog={initialCatalog} />
        </div>
      </Container>

      {/* Below the fold: conditional hooks, method, neutrality, FAQ, CTA. */}
      <ConditionalHooks />
      <HowItWorks />
      <TrustSection />
      <FaqSection />
      <ConversionBand />
    </article>
  )
}
