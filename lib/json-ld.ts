/**
 * lib/json-ld.ts
 * JSON-LD structured data helpers.
 * One Organization + WebSite entity referenced by @id from every page.
 */

import { LAST_UPDATED } from "@/src/data/published"
import { ORG, SITE_NAME, SITE_URL } from "@/lib/site"

const ORG_ID = `${SITE_URL}/#organization`
const SITE_ID = `${SITE_URL}/#website`

export const PRIMARY_CITATIONS = [
  "https://www.bls.gov/oes/tables.htm",
  "https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_b",
  "https://www.saferproducts.gov/",
] as const

/**
 * Serialize a JSON-LD object into a <script> tag string for dangerouslySetInnerHTML.
 *
 * Every less-than character is rewritten to its JSON unicode escape. Plain
 * JSON.stringify will happily emit a closing script sequence that appears inside
 * a string value, and the HTML parser treats that as the end of the script
 * element regardless of the JSON quoting around it — enough to break out of the
 * tag and inject markup. The escape is invisible to JSON parsers, which decode
 * it straight back to a less-than character, so the structured data a crawler
 * reads is byte-for-byte the same document.
 *
 * Defense in depth: today every value is authored in this repo, but the helpers
 * take arbitrary strings (page titles, FAQ answers) and one CMS-fed or
 * user-derived value later would otherwise be a stored-XSS hole.
 */
export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data, null, 0).replace(/</g, "\\u003c")
}

/** The global Organization node. Include once per page via <script type="application/ld+json">. */
export function organizationLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    legalName: ORG.legalName,
    url: SITE_URL,
    description:
      "Net-present-cost math on real data — giving homeowners an honest verdict on whether to repair or replace a broken appliance.",
    address: {
      "@type": "PostalAddress",
      streetAddress: ORG.address.street,
      addressLocality: ORG.address.locality,
      addressRegion: ORG.address.region,
      postalCode: ORG.address.postalCode,
      addressCountry: ORG.address.country,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: ORG.email,
    },
    sameAs: [],
  }
}

/** The global WebSite node with SearchAction. */
export function websiteLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    publisher: { "@id": ORG_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  }
}

/** WebApplication JSON-LD for the interactive appliance decision calculator. */
export function webApplicationLd(opts?: {
  dateModified?: string
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${SITE_URL}/#calculator`,
    name: `${SITE_NAME} Appliance Repair vs. Replace Calculator`,
    url: SITE_URL,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    dateModified: opts?.dateModified ?? LAST_UPDATED,
    citation: [...PRIMARY_CITATIONS],
    description:
      "Free, 100% ad-free and lead-wall-free appliance repair-vs-replace decision calculator using Weibull survival probability, Net Present Cost (NPC) math, BLS OEWS 49-9031 labor rates, and U.S. EIA residential energy benchmarks.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
  }
}

/** Article JSON-LD for guide and editorial pages. */
export function articleLd(opts: {
  url: string
  title: string
  description: string
  dateModified: string
}): Record<string, unknown> {
  const fullUrl = `${SITE_URL}${opts.url}`
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${fullUrl}#article`,
    headline: opts.title,
    description: opts.description,
    url: fullUrl,
    dateModified: opts.dateModified,
    citation: [...PRIMARY_CITATIONS],
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
  }
}

/** FAQPage JSON-LD. */
export function faqLd(faqs: { q: string; a: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  }
}

/** BreadcrumbList JSON-LD. */
export function breadcrumbLd(
  items: { name: string; href: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.href}`,
    })),
  }
}

/** Combine multiple JSON-LD nodes into a @graph for a single <script> tag. */
export function graphLd(...nodes: Record<string, unknown>[]): Record<string, unknown> {
  const cleaned = nodes.map(({ "@context": _ctx, ...rest }) => ({ ...rest }))
  const breadcrumb = cleaned.find((n) => n["@type"] === "BreadcrumbList")
  const items = Array.isArray(breadcrumb?.itemListElement)
    ? (breadcrumb.itemListElement as Array<Record<string, unknown>>)
    : []
  const lastItem = items.length > 0 ? items[items.length - 1] : undefined
  const article = cleaned.find((n) => n["@type"] === "Article")
  const webPageNode = cleaned.find(
    (n) =>
      n["@type"] === "WebPage" ||
      n["@type"] === "WebApplication" ||
      n["@type"] === "SoftwareApplication" ||
      n["@type"] === "FinancialProduct",
  )
  const pageUrl =
    (typeof webPageNode?.url === "string" && webPageNode.url) ||
    (typeof article?.url === "string" && article.url) ||
    (typeof lastItem?.item === "string" && lastItem.item) ||
    SITE_URL
  const pageBase = pageUrl.replace(/\/+$/, "")

  if (!webPageNode) {
    const pageName =
      (typeof article?.headline === "string" && article.headline) ||
      (typeof lastItem?.name === "string" && lastItem.name) ||
      SITE_NAME
    cleaned.push({
      "@type": "WebPage",
      "@id": `${pageBase}/#webpage`,
      url: pageUrl,
      name: pageName,
      dateModified:
        (typeof article?.dateModified === "string" && article.dateModified) ||
        LAST_UPDATED,
      citation: [...PRIMARY_CITATIONS],
      isPartOf: { "@id": SITE_ID },
      publisher: { "@id": ORG_ID },
    })
  }

  for (const node of cleaned) {
    if (node["@type"] === "BreadcrumbList") {
      if (!node["@id"]) node["@id"] = `${pageBase}/#breadcrumb`
      if (!node.isPartOf) node.isPartOf = { "@id": SITE_ID }
    } else if (node["@type"] === "FAQPage") {
      if (!node["@id"]) node["@id"] = `${pageBase}/#faq`
      if (!node.isPartOf) node.isPartOf = { "@id": SITE_ID }
      if (!node.publisher) node.publisher = { "@id": ORG_ID }
    }
  }

  return {
    "@context": "https://schema.org",
    "@graph": cleaned,
  }
}

// ── Back-compat aliases used by the editorial page templates ─────────────────

export const organizationEntity = (_siteUrl?: string) => organizationLd()

export const breadcrumbList = (items: { name: string; url: string }[]) =>
  breadcrumbLd(
    items.map((it) => ({
      name: it.name,
      href: it.url.replace(/^https?:\/\/[^/]+/, "") || "/",
    })),
  )

export const jsonLd = jsonLdScript

export const faqPage = faqLd

/** WebPage JSON-LD used by editorial + metro pages. */
export function webPage(opts: {
  url: string
  name?: string
  title?: string
  description: string
  dateModified?: string
}): Record<string, unknown> {
  const fullUrl = `${SITE_URL}${opts.url}`
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${fullUrl.replace(/\/+$/, "")}/#webpage`,
    name: opts.name ?? opts.title ?? "",
    description: opts.description,
    url: fullUrl,
    dateModified: opts.dateModified ?? LAST_UPDATED,
    citation: [...PRIMARY_CITATIONS],
    isPartOf: { "@id": SITE_ID },
    publisher: { "@id": ORG_ID },
  }
}

/**
 * Drop-in <JsonLd data={...} /> component.
 * Defined with createElement so this stays a plain .ts module.
 */
import { createElement } from "react"
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return createElement("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: jsonLdScript(data) },
  })
}
