import type { MetadataRoute } from "next"
import { GUIDE_SLUGS, METRO_SLUGS } from "@/lib/page-data"
import { GUIDE_DATE, METRO_DATE, PAGE_DATES } from "@/lib/page-dates"
import { SITE_URL as SITE } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  const static_pages: MetadataRoute.Sitemap = [
    { url: SITE, lastModified: PAGE_DATES["/"], changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE}/vs/50-percent-appliance-rule-vs-weibull-npc-math`, lastModified: PAGE_DATES["/vs/50-percent-appliance-rule-vs-weibull-npc-math"], changeFrequency: "monthly", priority: 0.85 },
    { url: `${SITE}/how-it-works`, lastModified: PAGE_DATES["/how-it-works"], changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/methodology`, lastModified: PAGE_DATES["/methodology"], changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/cost-guides`, lastModified: PAGE_DATES["/cost-guides"], changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/local-costs`, lastModified: PAGE_DATES["/local-costs"], changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/recall-checks`, lastModified: PAGE_DATES["/recall-checks"], changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/for-technicians`, lastModified: PAGE_DATES["/for-technicians"], changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/about`, lastModified: PAGE_DATES["/about"], changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE}/privacy`, lastModified: PAGE_DATES["/privacy"], changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/terms`, lastModified: PAGE_DATES["/terms"], changeFrequency: "yearly", priority: 0.2 },
  ]

  // Both blocks below are derived from lib/page-data.ts, so adding a guide or
  // a metro there puts it in the sitemap automatically — never hardcode a
  // slug here. GUIDE_SLUGS entries are objects (use `.slug`); METRO_SLUGS
  // entries are plain strings.
  const guide_pages: MetadataRoute.Sitemap = GUIDE_SLUGS.map((g) => ({
    url: `${SITE}/cost-guides/${g.slug}`,
    lastModified: GUIDE_DATE,
    changeFrequency: "monthly",
    priority: 0.85,
  }))

  const metro_pages: MetadataRoute.Sitemap = METRO_SLUGS.map((slug) => ({
    url: `${SITE}/local-costs/${slug}`,
    lastModified: METRO_DATE,
    changeFrequency: "monthly",
    priority: 0.7,
  }))

  return [...static_pages, ...guide_pages, ...metro_pages]
}
