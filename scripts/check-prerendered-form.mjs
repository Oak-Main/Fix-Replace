/**
 * Post-build check: the intake form must ship in the prerendered home page.
 *
 * The home page's HTML is what a visitor's browser can show before any
 * JavaScript runs. If the calculator card falls back to a client fetch of
 * /api/catalog before rendering (as it did before 2026-12-01), the first field
 * only appears after the bundle has downloaded, hydrated and a round-trip has
 * completed — seconds after the rest of the page has painted on a slow phone.
 *
 * Reads the build output, so run it after `next build`:
 *   npm run check:prerendered-form          (exit 1 if any control is missing)
 * NEXT_DIST_DIR may point at another build directory (local before/after runs).
 */
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

const distDir = process.env.NEXT_DIST_DIR || ".next"
const file = join(process.cwd(), distDir, "server", "app", "index.html")

if (!existsSync(file)) {
  console.error(`✗ ${file} not found — run \`next build\` first`)
  process.exit(1)
}

const html = readFileSync(file, "utf8")

// Every control a visitor needs for "three fields are enough", by id.
const REQUIRED_CONTROLS = [
  ["select", "appliance"],
  ["input", "age"],
  ["input", "quote"],
  ["select", "component"],
  ["select", "metro-select"],
]
const missing = []
for (const [tag, id] of REQUIRED_CONTROLS) {
  const re = new RegExp(`<${tag}\\b[^>]*\\bid="${id}"[^>]*>`, "i")
  if (!re.test(html)) missing.push(`<${tag} id="${id}">`)
}

// The appliance list is real options, not an empty shell.
const applianceBlock = html.match(/<select\b[^>]*\bid="appliance"[^>]*>([\s\S]*?)<\/select>/i)
const optionCount = applianceBlock ? (applianceBlock[1].match(/<option\b/g) || []).length : 0
if (optionCount < 2) missing.push(`<select id="appliance"> with real <option>s (found ${optionCount})`)

// A submit control, and no loading skeleton left in the markup.
if (!/<button\b[^>]*type="submit"/i.test(html)) missing.push('<button type="submit">')
if (/aria-busy="true"/.test(html) && /animate-pulse/.test(html)) missing.push("no loading skeleton in the prerendered form")

// Input typed before the page's JavaScript loads must survive hydration:
// the recorder script (lib/early-form.ts) has to be in the HTML ahead of it.
if (!/id="calculator-card"/.test(html)) missing.push('<section id="calculator-card">')
if (!html.includes("__rrEarlyForm")) missing.push("the early-input recorder script")

if (missing.length) {
  console.error("✗ the prerendered home page is missing intake-form controls:")
  for (const m of missing) console.error(`    - ${m}`)
  console.error(`  (checked ${file})`)
  process.exit(1)
}
console.log(`✓ prerendered home page ships the intake form (${optionCount} appliance options) — ${file}`)
