/**
 * Google Analytics, loaded only when allowed.
 *
 * Visitors in the EEA, the UK and Switzerland, and anyone whose country we
 * cannot tell, are asked first; nothing is loaded and no cookie is set until
 * they agree. Elsewhere it loads straight away. Anyone can change the answer
 * from the footer.
 *
 * Events carry no typed values: no quote, age, ZIP code, brand, model or barcode.
 */

export const GA_ID = "G-RSMKQ5ZTYN"
const CHOICE_KEY = "ror-analytics"
export const OPEN_CHOICES_EVENT = "ror:analytics-choices"

export type AnalyticsChoice = "granted" | "denied"

const ASK_FIRST = new Set(
  (
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE " + // EU
    "IS LI NO GB CH " + // rest of the EEA, UK, Switzerland
    "AX GF GP MF MQ RE YT GI GG JE IM" // territories where the same rules apply
  ).split(" "),
)

/** Unknown, Tor and malformed codes ask first. */
export function mustAskFirst(country: string | null | undefined): boolean {
  if (!country || !/^[A-Z]{2}$/.test(country) || country === "XX") return true
  return ASK_FIRST.has(country)
}

/** Cloudflare, which serves the site, answers this path itself. */
export async function visitorCountry(): Promise<string | null> {
  try {
    const res = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(3000) })
    if (!res.ok) return null
    return /^loc=([A-Z0-9]{2})$/m.exec(await res.text())?.[1] ?? null
  } catch {
    return null
  }
}

export function readChoice(): AnalyticsChoice | null {
  try {
    const v = localStorage.getItem(CHOICE_KEY)
    return v === "granted" || v === "denied" ? v : null
  } catch {
    return null
  }
}

export function saveChoice(choice: AnalyticsChoice) {
  try {
    localStorage.setItem(CHOICE_KEY, choice)
  } catch {
    // Private mode: the answer lasts for this page only.
  }
}

type GtagWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
  [key: `ga-disable-${string}`]: boolean | undefined
}

export function startAnalytics() {
  const w = window as unknown as GtagWindow
  w[`ga-disable-${GA_ID}`] = false
  if (w.gtag) return
  w.dataLayer = w.dataLayer ?? []
  w.gtag = function gtag() {
    // gtag.js reads the arguments object itself, not an array copy.
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments)
  }
  w.gtag("js", new Date())
  w.gtag("config", GA_ID)
  const script = document.createElement("script")
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(script)
}

export function stopAnalytics() {
  const w = window as unknown as GtagWindow
  w[`ga-disable-${GA_ID}`] = true
  const bare = location.hostname.replace(/^www\./, "")
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim()
    if (!name.startsWith("_ga")) continue
    for (const domain of ["", `; domain=.${bare}`, `; domain=${location.hostname}`]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`
    }
  }
}

interface Events {
  /** A finished calculation, by outcome only. */
  verdict_completed: { verdict: "repair" | "replace" | "uncertain" }
  /** A click on a shop link after the verdict. */
  partner_click: { merchant: string; link_kind: "part" | "new_unit" }
}

/** Does nothing until analytics is running, so a refusal sends no events. */
export function track<K extends keyof Events>(event: K, params: Events[K]) {
  const w = window as unknown as GtagWindow
  if (w[`ga-disable-${GA_ID}`]) return
  w.gtag?.("event", event, params)
}
