import type { Metadata } from "next"
import Link from "next/link"
import { PageHero } from "@/components/site/page-hero"
import { Container } from "@/components/ui/container"
import { breadcrumbLd, organizationLd, websiteLd, graphLd, jsonLdScript } from "@/lib/json-ld"
import { ORG, SITE_URL, ogImageUrl } from "@/lib/site"

export const metadata: Metadata = {
  title: "About RepairOrReplace — Why This Tool Exists",
  description:
    "RepairOrReplace is a free, ad-free, independent decision tool built to answer one question honestly. No shop links above the analysis. Your entries are not saved.",
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: "About RepairOrReplace",
    description: "A free, independent repair-vs-replace calculator with no sign-up wall, no ads, and no lead capture.",
    url: `${SITE_URL}/about`,
    images: [
      {
        url: ogImageUrl({
          type: "editorial",
          title: "Why this tool exists",
          description: "Free, ad-free, independent — no sign-up wall and no lead capture.",
        }),
        width: 1200,
        height: 630,
        alt: "About RepairOrReplace",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

export default function AboutPage() {
  const ld = graphLd(
    organizationLd(),
    websiteLd(),
    breadcrumbLd([{ name: "Home", href: "/" }, { name: "About", href: "/about" }]),
  )
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }} />
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
        eyebrow="About"
        heading="Why this tool exists"
        lede="One everyday homeowner question — repair or replace? — deserves a straight answer grounded in real labor and energy data, not a sales funnel."
      />
      <Container>
        <div className="mx-auto max-w-[68ch] py-12 pb-24">
          <div className="flex flex-col gap-8 text-(length:--text-base) leading-relaxed text-(--color-body)">
            <p>
              RepairOrReplace runs net-present-cost math on your appliance situation and tells you which option costs less over the life of a new unit. Repair wages come from the Bureau of Labor Statistics and energy prices from the Energy Information Administration. Lifespans, part costs and appliance prices are our own estimates, and the methodology page says which is which.
            </p>
            <p>
              There are no email walls and no partner links above the analysis. Your entries are sent to our server to work out the answer and are not saved.
            </p>
            <p>
              Shop links appear after the verdict, clearly labelled, so you can act on the recommendation if you choose. They never influence the calculation. None of them pays us today.
            </p>
            <p>
              The methodology is fully open. Every data source and assumption is documented at{" "}
              <Link href="/methodology" className="text-(--color-brand) underline decoration-1 underline-offset-2 hover:text-(--color-brand-strong)">/methodology</Link>
              . If you find an error, the contact information is in the footer.
            </p>
            <p>
              The site is operated by {ORG.legalName}, based in {ORG.address.locality}, {ORG.address.region}.
            </p>
          </div>
        </div>
      </Container>
    </>
  )
}
