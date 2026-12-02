/**
 * lib/catalog-payload.ts
 * Server-only module — the one projection from the decision engine's catalog
 * (src/core/catalog) down to the lean client contract in lib/catalog.ts.
 *
 * Both consumers import it so they can never drift apart:
 *   - GET /api/catalog answers with it (background revalidation and any
 *     client that still fetches the catalog).
 *   - The home page passes it to the intake form as SWR fallback data, so the
 *     form ships in the prerendered HTML instead of waiting for hydration and
 *     a catalog round-trip before the first field appears.
 * Never imported by client components (the engine data would ship to the browser).
 */
import { getCatalog } from "@/src/core/catalog"
import type { Catalog } from "@/lib/catalog"

export function catalogPayload(): Catalog {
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
