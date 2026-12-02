/**
 * lib/early-form.ts
 * Values a visitor typed into the intake form before the page's JavaScript
 * loaded, carried into the form's initial state.
 *
 * The home page ships the calculator in its HTML (lib/catalog-payload.ts feeds
 * it to the form at build time). On a slow connection the form is on screen
 * several seconds before React hydrates, and a visitor can start typing. React
 * would otherwise reset each controlled field to its initial empty state at
 * hydration and silently drop what they typed. A small inline script
 * (EARLY_INPUT_SCRIPT, rendered inside the calculator card) records input while
 * the HTML parses; the form seeds its first client state from that record.
 */
import type { Catalog } from "@/lib/catalog"

export const EARLY_INPUT_SCRIPT = `(function (w) {
  if (w.__rrEarlyForm) return;
  var values = {};
  function record(e) {
    var t = e.target;
    if (!t || !t.id || !t.closest || !t.closest("#calculator-card")) return;
    values[t.id] = t.value;
  }
  document.addEventListener("input", record, true);
  document.addEventListener("change", record, true);
  w.__rrEarlyForm = {
    values: values,
    stop: function () {
      document.removeEventListener("input", record, true);
      document.removeEventListener("change", record, true);
      delete w.__rrEarlyForm;
    },
  };
})(window);`

export interface EarlyForm {
  values: Record<string, string>
  /** Stop recording and clear the record; called once the form has taken over. */
  stop: () => void
}

export interface InitialForm {
  category: string
  tier: string
  age: string
  quote: string
  component: string
  fuel: "gas" | "electric"
  locationMode: "metro" | "zip"
  metro: string
  zip: string
  warranty: boolean
  energyStar: boolean
  upc: string
}

// Null on the server and once the form has taken over.
export function earlyForm(): EarlyForm | null {
  if (typeof window === "undefined") return null
  const early = (window as unknown as { __rrEarlyForm?: EarlyForm | undefined }).__rrEarlyForm
  return early && typeof early.values === "object" && typeof early.stop === "function" ? early : null
}

// Initial form state: the defaults, with anything typed before hydration kept.
// Only values the catalog knows are adopted (a stale or hand-edited pick falls
// back to its default); free-text fields are kept as typed.
export function initialForm(catalog: Catalog, early: EarlyForm | null): InitialForm {
  const firstCategory = catalog.categories[0]
  const typed = (id: string): string => {
    const v = early?.values[id]
    return typeof v === "string" ? v : ""
  }
  const category = catalog.categories.find((c) => c.id === typed("appliance")) ?? firstCategory
  const component = category.components.find((c) => c.id === typed("component"))
  const metro = catalog.metros.find((m) => m.slug === typed("metro-select"))
  const zip = typed("zip-input").replace(/\D/g, "").slice(0, 5)
  return {
    category: category.id,
    tier: "mid",
    age: typed("age"),
    quote: typed("quote"),
    component: component ? component.id : "not_sure",
    fuel: category.defaultFuel,
    locationMode: zip ? "zip" : "metro",
    metro: metro ? metro.slug : (catalog.metros[0]?.slug ?? ""),
    zip,
    warranty: false,
    energyStar: true,
    upc: typed("upc"),
  }
}
