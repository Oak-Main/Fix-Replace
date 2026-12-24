import { LAST_UPDATED } from "@/src/data/published"

/**
 * When each page's own content last changed, for the sitemap. Change a date only
 * when that page's text or figures change, never because of a release.
 * Pages built from the shared figures move with LAST_UPDATED.
 */
export const PAGE_DATES: Record<string, string> = {
  "/": LAST_UPDATED,
  "/vs/50-percent-appliance-rule-vs-weibull-npc-math": LAST_UPDATED,
  "/how-it-works": LAST_UPDATED,
  "/methodology": LAST_UPDATED,
  "/cost-guides": LAST_UPDATED,
  "/local-costs": "2026-12-24",
  "/recall-checks": "2026-12-24",
  "/for-technicians": "2026-12-24",
  "/about": "2026-12-24",
  "/privacy": "2026-12-24",
  "/terms": "2026-12-24",
}
export const GUIDE_DATE = LAST_UPDATED
export const METRO_DATE = "2026-12-24"
