import { NextResponse } from "next/server"
import { catalogPayload } from "@/lib/catalog-payload"

/**
 * GET /api/catalog
 *
 * Single source of truth for the intake form. The projection from the
 * framework-agnostic decision engine (src/core/catalog) down to the lean
 * client contract lives in lib/catalog-payload.ts and is shared with the home
 * page, which bakes the same payload into the prerendered form. The domain
 * lives in exactly one place and the client ships no duplicated data.
 */
export function GET() {
  return NextResponse.json(catalogPayload(), {
    headers: {
      // Catalog is static domain data; allow long CDN caching.
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  })
}
