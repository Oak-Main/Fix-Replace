import type { Metadata } from "next"
import type { ReactNode } from "react"
import { PageHero } from "@/components/site/page-hero"
import { Container } from "@/components/ui/container"
import { breadcrumbLd, organizationLd, websiteLd, graphLd, jsonLdScript } from "@/lib/json-ld"
import { ORG, ORG_ADDRESS_LINE, SITE_URL, ogImageUrl } from "@/lib/site"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What RepairOrReplace collects: calculator entries are not stored and never sold. Google Analytics counts visits, and asks first in Europe and the UK.",
  alternates: { canonical: `${SITE_URL}/privacy` },
  openGraph: {
    title: "Privacy Policy — RepairOrReplace",
    description: "Your calculator entries are not stored and never sold. Google Analytics counts visits, and asks first in Europe and the UK.",
    url: `${SITE_URL}/privacy`,
    images: [
      {
        url: ogImageUrl({
          type: "editorial",
          title: "Privacy Policy",
          description: "What we collect, what we use for analytics, and what we never sell.",
        }),
        width: 1200,
        height: 630,
        alt: "Privacy policy",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

const SECTIONS: { heading: string; body: ReactNode }[] = [
  {
    heading: "What we collect",
    body: "Nothing that identifies you. The calculator inputs you enter — appliance type, age, repair quote — are processed on our servers to generate a result. They are not stored, logged, or associated with any identifier. If you ask for a recall check, a barcode is sent to the U.S. Consumer Product Safety Commission's public database to look it up; a brand and model are compared on our own server and sent nowhere. There is one narrow exception, and it is not about your inputs: to stop automated abuse, the calculator API holds the IP address a request arrives from in server memory for up to one minute, purely as a request counter. That address is never written to disk, never linked to your inputs, and never used to build a profile of you.",
  },
  {
    heading: "Analytics and advertising",
    body: "We use analytics tools to learn which pages people read, and as the site grows we plan to show ads from advertising networks. These tools may set cookies or similar identifiers and collect usage data such as pages viewed, approximate location derived from IP address, device type and referring site. We name each tool on this page when we turn it on. In use today: Google Analytics 4 (Google LLC), which sets first-party cookies to count visits, pages viewed, finished verdicts (repair, replace or withheld) and clicks on shop links, and Cloudflare Web Analytics (Cloudflare, Inc.), which Cloudflare adds to each page as it leaves its network and which sets no cookies. If you visit from the European Economic Area, the United Kingdom or Switzerland, or we cannot tell where you are, Google Analytics stays off until you allow it. You can change your answer at any time with the Analytics choices button in the footer; it is remembered in your browser. No ads run yet. The quote, age, ZIP code, brand, model and barcode you type are never sent to analytics, and we do not sell your data. When you open a shop link, analytics may record its address, which names the type of appliance or part.",
  },
  {
    heading: "Shareable result links",
    body: "Sharing a result is switched off in the current build. The endpoint that would save a result returns an error for every request, so no result is stored and no share link can be created today. When the feature does ship it will work like this: your result is saved on our servers under a random identifier, and the link carries only that identifier — not your inputs. Anyone holding the link could then load the saved result, so it would be worth sharing only with people you intend to. We will update this policy with the retention period before turning it on.",
  },
  {
    heading: "Third-party links",
    body: "The block that appears after your verdict links to shops. These are plain links: we have no paid arrangement with those shops today and earn nothing if you buy. They never influence the repair-vs-replace calculation. If we join a referral program we will say so beside the links and here. The cost guides and the other editorial pages link only to sources such as SaferProducts.gov and Recalls.gov.",
  },
  {
    heading: "Contact",
    body: (
      <>
        This site is operated by {ORG.legalName}. Questions about this policy can be sent to{" "}
        <a href={`mailto:${ORG.email}`} className="text-(--color-brand) underline decoration-1 underline-offset-2">
          {ORG.email}
        </a>{" "}
        or by post to {ORG.legalName}, {ORG_ADDRESS_LINE}. We will respond within 5 business days.
      </>
    ),
  },
]

export default function PrivacyPage() {
  const ld = graphLd(
    organizationLd(),
    websiteLd(),
    breadcrumbLd([{ name: "Home", href: "/" }, { name: "Privacy", href: "/privacy" }]),
  )
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }} />
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
        eyebrow="Legal"
        heading="Privacy policy"
        lede="Your calculator entries are not stored and never sold. Google Analytics counts visits, and asks first in Europe and the UK."
        provenanceLine="Effective December 24, 2026"
      />
      <Container>
        <div className="mx-auto max-w-[68ch] py-12 pb-24">
          <div className="flex flex-col gap-8">
            {SECTIONS.map((s) => (
              <section key={s.heading}>
                <h2 className="text-(length:--text-lg) font-semibold text-(--color-ink)">{s.heading}</h2>
                <p className="mt-2 text-(length:--text-base) leading-relaxed text-(--color-body)">{s.body}</p>
              </section>
            ))}
          </div>
        </div>
      </Container>
    </>
  )
}
