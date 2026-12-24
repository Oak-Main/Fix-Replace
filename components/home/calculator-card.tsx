"use client"

import * as React from "react"
import useSWR from "swr"
import { fetchCatalog, type Catalog } from "@/lib/catalog"
import type { CalculatePayload, CalculateResponse } from "@/lib/result"
import type { WebMcpSubmitEvent } from "@/types/webmcp"
import { cn } from "@/lib/utils"
import {
  stripQuoteFormatting,
  validateAge,
  validateQuote,
} from "@/lib/validate"
import { Button } from "@/components/ui/button"
import { Field, Label, FieldHint, Input, Select } from "@/components/ui/field"
import { Segmented } from "@/components/ui/segmented"
import { Switch } from "@/components/ui/switch"

const NOT_SURE = "not_sure"
/** Not repairable, so the quote is not asked for. */
const TANK_LEAK = "tank_leak"

interface FormState {
  category: string
  tier: string
  age: string
  quote: string
  component: string
  fuel: string
  locationMode: "metro" | "zip"
  metro: string
  zip: string
  warranty: boolean
  energyStar: boolean
  upc: string
  brand: string
  model: string
}

interface CalculatorCardProps {
  initialCatalog?: Catalog
  onSubmit: (payload: CalculatePayload) => Promise<CalculateResponse | null>
  submitting: boolean
  /** True only after a successful verdict — drives the "Recalculate" relabel. */
  submitted: boolean
}

export function CalculatorCard({
  initialCatalog,
  onSubmit,
  submitting,
  submitted,
}: CalculatorCardProps) {
  const { data: catalog, isLoading } = useSWR<Catalog>(
    "/api/catalog",
    fetchCatalog,
    {
      fallbackData: initialCatalog,
      revalidateOnFocus: false,
      revalidateOnMount: !initialCatalog,
    },
  )

  return (
    <section
      id="appliance-calculator"
      data-aeo-interactive="true"
      aria-labelledby="calculator-heading"
      className="relative flex scroll-mt-24 flex-col rounded-(--radius-lg) border border-(--color-line) bg-(--color-surface) shadow-(--shadow-md)"
    >
      <div className="flex flex-col gap-1 p-6 pb-4 max-sm:pt-4">
        <div className="hidden items-center gap-2 sm:flex">
          <span className="inline-flex size-2 rounded-full bg-(--color-repair)" aria-hidden />
          <span
            className="inline-flex size-2 rounded-full bg-(--color-replace)"
            aria-hidden
          />
          <p className="text-(length:--text-xs) font-semibold uppercase tracking-[0.14em] text-(--color-muted)">
            The calculator
          </p>
        </div>
        {/* This h2 is the sitewide CTA target ("/#calculator-heading"), so the
            scroll offset has to live here too — the browser scrolls the element
            that owns the id, and the site header is a 64px sticky bar. */}
        <h2
          id="calculator-heading"
          className="scroll-mt-24 text-(length:--text-xl) font-semibold text-(--color-ink)"
        >
          Get your verdict
        </h2>
        <p className="text-(length:--text-sm) text-(--color-muted)">
          Three fields are enough. The rest sharpen the estimate.
        </p>
      </div>

      {isLoading || !catalog ? (
        <FormSkeleton />
      ) : (
        <CalculatorForm
          catalog={catalog}
          onSubmit={onSubmit}
          submitting={submitting}
          submitted={submitted}
        />
      )}
    </section>
  )
}

function CalculatorForm({
  catalog,
  onSubmit,
  submitting,
  submitted,
}: {
  catalog: Catalog
  onSubmit: (payload: CalculatePayload) => Promise<CalculateResponse | null>
  submitting: boolean
  submitted: boolean
}) {
  const firstCategory = catalog.categories[0]

  const [form, setForm] = React.useState<FormState>(() => ({
    category: firstCategory.id,
    tier: "mid",
    age: "",
    quote: "",
    component: NOT_SURE,
    fuel: firstCategory.defaultFuel,
    locationMode: "metro",
    // Blank until the reader picks: national figures, never someone else's city.
    metro: "",
    zip: "",
    warranty: false,
    energyStar: true,
    upc: "",
    brand: "",
    model: "",
  }))
  const [quoteError, setQuoteError] = React.useState<string | null>(null)
  const [ageError, setAgeError] = React.useState<string | null>(null)

  const activeCategory =
    catalog.categories.find((c) => c.id === form.category) ?? firstCategory

  const tankLeak = form.component === TANK_LEAK

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  // When the appliance changes, reset the dependent fields (component list and
  // the fuel default both belong to the new category).
  function onCategoryChange(id: string) {
    const next = catalog.categories.find((c) => c.id === id)
    setForm((f) => ({
      ...f,
      category: id,
      component: NOT_SURE,
      fuel: next?.defaultFuel ?? f.fuel,
    }))
  }

  // Location toggle retargets the label's `for` and moves focus to the
  // revealed field (only after the user has interacted, never on mount).
  const metroRef = React.useRef<HTMLSelectElement>(null)
  const zipRef = React.useRef<HTMLInputElement>(null)
  const locationTouched = React.useRef(false)
  React.useEffect(() => {
    if (!locationTouched.current) return
    if (form.locationMode === "metro") metroRef.current?.focus()
    else zipRef.current?.focus()
  }, [form.locationMode])

  function onQuoteChange(value: string) {
    const stripped = stripQuoteFormatting(value)
    set("quote", stripped)
    // Clear the error as soon as the user corrects it.
    if (quoteError && !validateQuote(stripped)) setQuoteError(null)
  }

  function onAgeChange(value: string) {
    set("age", value)
    if (ageError && !validateAge(value)) setAgeError(null)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nativeEvent = e.nativeEvent as WebMcpSubmitEvent
    const isAgent =
      Boolean(nativeEvent?.agentInvoked) &&
      typeof nativeEvent?.respondWith === "function"

    let effectiveCategory = form.category
    let effectiveAge = form.age
    let effectiveQuote = form.quote
    let effectiveComponent = form.component
    let effectiveMetro = form.metro
    let effectiveZip = form.zip
    let effectiveUpc = form.upc
    let effectiveBrand = form.brand
    let effectiveModel = form.model

    if (isAgent) {
      const fd = new FormData(e.currentTarget)
      const fdCategory = fd.get("applianceType")
      const fdAge = fd.get("ageYears")
      const fdQuote = fd.get("repairQuote")
      const fdComponent = fd.get("faultComponent")
      const fdMetro = fd.get("metro")
      const fdZip = fd.get("zip")
      const fdUpc = fd.get("upc")
      const fdBrand = fd.get("brand")
      const fdModel = fd.get("model")
      if (typeof fdCategory === "string" && fdCategory) effectiveCategory = fdCategory
      if (typeof fdAge === "string" && fdAge.trim() !== "") effectiveAge = fdAge
      if (typeof fdQuote === "string" && fdQuote.trim() !== "") {
        effectiveQuote = stripQuoteFormatting(fdQuote)
      }
      if (typeof fdComponent === "string" && fdComponent) effectiveComponent = fdComponent
      if (typeof fdMetro === "string" && fdMetro) effectiveMetro = fdMetro
      if (typeof fdZip === "string" && fdZip) effectiveZip = fdZip
      if (typeof fdUpc === "string" && fdUpc) effectiveUpc = fdUpc
      if (typeof fdBrand === "string" && fdBrand) effectiveBrand = fdBrand
      if (typeof fdModel === "string" && fdModel) effectiveModel = fdModel
    }

    const needsQuote = effectiveComponent !== TANK_LEAK
    const quoteErr = needsQuote ? validateQuote(effectiveQuote) : null
    setQuoteError(quoteErr)
    if (quoteErr) {
      if (isAgent) {
        nativeEvent.respondWith?.(Promise.resolve({ error: quoteErr }))
      } else {
        document.getElementById("quote")?.focus()
      }
      return
    }
    const ageErr = validateAge(effectiveAge)
    setAgeError(ageErr)
    if (ageErr) {
      if (isAgent) {
        nativeEvent.respondWith?.(Promise.resolve({ error: ageErr }))
      } else {
        document.getElementById("age")?.focus()
      }
      return
    }

    const resolvedCategory =
      catalog.categories.find((c) => c.id === effectiveCategory) ?? activeCategory

    // Build the request payload for the verdict engine. A blank age is omitted
    // entirely; a typed 0 is sent as 0 — they are different answers.
    const payload: CalculatePayload = {
      category: effectiveCategory,
      tier: form.tier,
      component: effectiveComponent === NOT_SURE ? null : effectiveComponent,
      warranty: form.warranty,
      energyStar: form.energyStar,
    }
    if (needsQuote) payload.quote = Number(effectiveQuote)
    if (form.locationMode === "metro" && effectiveMetro) {
      payload.location = { metro: effectiveMetro }
    } else if (effectiveZip) {
      payload.location = { zip: effectiveZip }
    }
    if (effectiveAge.trim() !== "") payload.age = Number(effectiveAge)
    if (resolvedCategory.fuelDependent) payload.fuel = form.fuel
    if (effectiveUpc.trim() !== "") payload.upc = effectiveUpc.trim()
    if (effectiveBrand.trim() !== "") payload.brand = effectiveBrand.trim()
    if (effectiveModel.trim() !== "") payload.model = effectiveModel.trim()

    const calculationPromise = onSubmit(payload)
    if (isAgent) {
      nativeEvent.respondWith?.(
        calculationPromise.then((result) => {
          if (!result) {
            return { error: "Calculation failed to produce a deterministic verdict." }
          }
          if (result.terminalFault) {
            // No cost comparison exists for a fault that cannot be repaired.
            return { verdict: result.verdict, summary: result.verdictExplanation }
          }
          return {
            verdict: result.verdict,
            applianceType: payload.category,
            ageYears: payload.age ?? 0,
            repairQuote: payload.quote,
            replacementCost: Math.round(result.npc.replaceBreakdown.upfront),
            repairNpc: Math.round(result.npc.repair),
            replaceNpc: Math.round(result.npc.replace),
            netAdvantage: Math.round(result.npc.advantageOfReplacing),
          }
        }),
      )
    }
  }

  const locationLabelFor =
    form.locationMode === "metro" ? "metro-select" : "zip-input"

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      toolname="calculate_appliance_repair_vs_replace_npc"
      tooldescription="Compute a deterministic appliance repair-vs-replace verdict using Weibull survival modeling, Net Present Cost (NPC) math, localized BLS OEWS 49-9031 labor rates, and U.S. EIA residential energy benchmarks."
      className="flex flex-col"
    >
      <div className="flex flex-col gap-5 px-6 pb-4">
        {/* Appliance */}
        <Field>
          <Label htmlFor="appliance">Appliance</Label>
          <Select
            id="appliance"
            name="applianceType"
            toolparamdescription="Appliance category slug (e.g., refrigerator_freestanding, dishwasher, washer_frontload, dryer, hvac_central, water_heater)."
            value={form.category}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            {catalog.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>

        {/* Brand tier */}
        <Field>
          <Label htmlFor="tier-group" id="tier-label">
            Brand tier
          </Label>
          <Segmented
            name="tier"
            aria-label="Brand tier"
            value={form.tier}
            onValueChange={(v) => set("tier", v)}
            options={catalog.tiers.map((t) => ({
              value: t.id,
              label: t.label,
            }))}
            className="w-full"
          />
        </Field>

        {/* Age + quote side by side */}
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <Label htmlFor="age">Age in years</Label>
            <Input
              id="age"
              name="ageYears"
              toolparamdescription="Current age of the broken appliance in whole years (0 to 150)."
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="e.g. 7"
              value={form.age}
              onChange={(e) => onAgeChange(e.target.value)}
              onBlur={() => setAgeError(validateAge(form.age))}
              aria-invalid={ageError ? true : undefined}
              aria-describedby={ageError ? "age-error" : undefined}
            />
            {ageError ? (
              <FieldHint id="age-error" className="text-(--color-danger-ink)">
                {ageError}
              </FieldHint>
            ) : null}
          </Field>
          <Field>
            <Label htmlFor="quote">
              Repair quote{" "}
              {tankLeak ? (
                <span className="text-(--color-muted)">(not needed)</span>
              ) : (
                <span className="text-(--color-danger-ink)" aria-hidden>
                  *
                </span>
              )}
            </Label>
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-(length:--text-sm) text-(--color-muted)"
                aria-hidden
              >
                $
              </span>
              <Input
                id="quote"
                name="repairQuote"
                toolparamdescription="Technician out-the-door repair quote in US dollars (USD, strictly greater than 0)."
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="260"
                className="pl-7"
                value={form.quote}
                onChange={(e) => onQuoteChange(e.target.value)}
                onBlur={() => setQuoteError(tankLeak ? null : validateQuote(form.quote))}
                aria-invalid={quoteError ? true : undefined}
                aria-describedby={quoteError ? "quote-error" : undefined}
              />
            </div>
            {quoteError ? (
              <FieldHint id="quote-error" className="text-(--color-danger-ink)">
                {quoteError}
              </FieldHint>
            ) : null}
          </Field>
        </div>

        {/* Failed part / symptom */}
        <Field>
          <Label htmlFor="component">Failed part or symptom</Label>
          <Select
            id="component"
            name="faultComponent"
            toolparamdescription="Optional failed component identifier for repeat-failure and hazard modeling, or not_sure."
            value={form.component}
            onChange={(e) => {
              set("component", e.target.value)
              if (e.target.value === TANK_LEAK) setQuoteError(null)
            }}
          >
            <option value={NOT_SURE}>I&apos;m not sure</option>
            {activeCategory.components.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>
          {tankLeak ? (
            <FieldHint>
              Pick this only if water comes from the tank itself. A leaking fitting, drain valve or
              relief valve can often be repaired.
            </FieldHint>
          ) : null}
        </Field>

        {/* Fuel type — only for fuel-dependent categories */}
        {activeCategory.fuelDependent ? (
          <Field>
            <Label htmlFor="fuel-group">Fuel type</Label>
            <Segmented
              name="fuel"
              aria-label="Fuel type"
              value={form.fuel}
              onValueChange={(v) => set("fuel", v)}
              options={[
                { value: "gas", label: "Gas" },
                { value: "electric", label: "Electric" },
              ]}
              className="w-full"
            />
          </Field>
        ) : null}

        {/* Location — Metro vs ZIP toggle */}
        <Field>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={locationLabelFor}>Location</Label>
            <div
              role="group"
              aria-label="Location input method"
              className="inline-flex rounded-(--radius-sm) border border-(--color-line) bg-(--color-surface-2) p-0.5"
            >
              {(["metro", "zip"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={form.locationMode === mode}
                  onClick={() => {
                    locationTouched.current = true
                    set("locationMode", mode)
                  }}
                  className={cn(
                    "rounded-[calc(var(--radius-sm)-3px)] min-h-11 px-3.5 text-(length:--text-xs) font-medium transition-colors [transition-duration:var(--duration-fast)]",
                    "has-[:focus-visible]:outline-2",
                    form.locationMode === mode
                      ? "bg-(--color-surface) text-(--color-ink) shadow-(--shadow-xs)"
                      : "text-(--color-muted) hover:text-(--color-body)",
                  )}
                >
                  {mode === "metro" ? "Metro" : "ZIP code"}
                </button>
              ))}
            </div>
          </div>

          {form.locationMode === "metro" ? (
            <Select
              id="metro-select"
              name="metro"
              toolparamdescription="Optional US metropolitan labor market slug for BLS OEWS 49-9031 regional repair wage adjustment."
              ref={metroRef}
              value={form.metro}
              onChange={(e) => set("metro", e.target.value)}
            >
              <option value="">Choose your area</option>
              {catalog.metros.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </Select>
          ) : (
            <Input
              id="zip-input"
              name="zip"
              toolparamdescription="Optional 5-digit US ZIP code for regional labor and state residential energy rate adjustment."
              ref={zipRef}
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="e.g. 60601"
              maxLength={5}
              value={form.zip}
              onChange={(e) =>
                set("zip", e.target.value.replace(/\D/g, "").slice(0, 5))
              }
            />
          )}
          <FieldHint>
            {form.locationMode === "metro"
              ? form.metro
                ? "Sets local repair wages and your state's energy prices."
                : "Using U.S. averages until you choose. Not listed? Enter your ZIP code."
              : "Sets your state's energy prices, and local wages in the metros we cover."}
          </FieldHint>
        </Field>

        {/* Switches */}
        <div className="flex flex-col gap-3 rounded-(--radius-md) border border-(--color-line) bg-(--color-surface-2) p-4">
          <SwitchRow
            id="warranty"
            label="Still under warranty?"
            checked={form.warranty}
            onChange={(v) => set("warranty", v)}
          />
          <SwitchRow
            id="energy-star"
            label="Replace with ENERGY STAR?"
            checked={form.energyStar}
            onChange={(v) => set("energyStar", v)}
          />
        </div>

        {/* Recall check */}
        <details
          id="advanced-recall"
          className="group rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) [&_summary::-webkit-details-marker]:hidden"
        >
          <summary className="flex cursor-pointer items-center justify-between gap-2 rounded-(--radius-md) px-4 py-3 text-(length:--text-sm) font-medium text-(--color-ink) focus-visible:outline-2 focus-visible:outline-(--color-ring)">
            <span>Check for safety recalls (optional)</span>
            <svg
              viewBox="0 0 20 20"
              className="size-4 shrink-0 text-(--color-muted) transition-transform [transition-duration:var(--duration-fast)] group-open:rotate-180"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden
            >
              <path d="M5 7.5 10 12.5 15 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="flex flex-col gap-4 border-t border-(--color-line) px-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <Label htmlFor="brand">Brand</Label>
                <Input
                  id="brand"
                  name="brand"
                  toolparamdescription="Optional appliance brand, used to search CPSC recall notices."
                  autoComplete="off"
                  maxLength={40}
                  placeholder="e.g. Whirlpool"
                  value={form.brand}
                  onChange={(e) => set("brand", e.target.value)}
                />
              </Field>
              <Field>
                <Label htmlFor="model">Model number</Label>
                <Input
                  id="model"
                  name="model"
                  toolparamdescription="Optional model number from the appliance label, used to search CPSC recall notices."
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={40}
                  placeholder="On the label"
                  value={form.model}
                  onChange={(e) => set("model", e.target.value)}
                />
              </Field>
            </div>
            <Field>
              <Label htmlFor="upc">Barcode number (UPC)</Label>
              <Input
                id="upc"
                name="upc"
                toolparamdescription="Optional 12-to-14 digit appliance model UPC for live CPSC SaferProducts.gov recall lookup."
                inputMode="numeric"
                placeholder="12 to 14 digits"
                value={form.upc}
                onChange={(e) => set("upc", e.target.value)}
              />
              <FieldHint>
                Brand and model work best. Many recall notices list no barcode.
              </FieldHint>
            </Field>
          </div>
        </details>
      </div>

      {/* Keep the primary action in flow so it cannot cover focused fields. */}
      <div className="relative z-10 mt-1">
        <div className="rounded-b-(--radius-lg) border-t border-(--color-line) bg-(--color-surface) px-6 pb-6 pt-4">
          <Button type="submit" size="lg" block disabled={submitting}>
            {submitting
              ? "Running the numbers…"
              : submitted
                ? "Recalculate"
                : "Get my verdict"}
          </Button>
          <p
            className={cn(
              "mt-2 min-h-4 text-center text-(length:--text-xs)",
              submitting ? "text-(--color-brand-ink)" : "text-(--color-muted)",
            )}
          >
            {submitting
              ? "Crunching net-present cost on real data."
              : "Free. No sign-up. Your answer stays on this page."}
          </p>
        </div>
      </div>
    </form>
  )
}

function SwitchRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-(length:--text-sm) font-medium text-(--color-ink)">
        {label}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

/* Mirrors the default (non-fuel, metro) form layout so the card reserves its
 * real height and does not shift when the catalog resolves (CLS < 0.05). */
function FormSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      <div className="flex flex-col gap-5 px-6 pb-4">
        <SkelField />
        <SkelField control="h-[62px]" />
        <div className="grid grid-cols-2 gap-4">
          <SkelField />
          <SkelField />
        </div>
        <SkelField />
        <SkelField />
        <div className="skeleton h-[92px]" />
        <div className="skeleton h-[50px]" />
      </div>
      <div className="border-t border-(--color-line) bg-(--color-surface) px-6 pb-6 pt-4">
        <div className="skeleton h-12" />
        <div className="mx-auto mt-2 h-4 w-2/3 skeleton" />
      </div>
    </div>
  )
}

function SkelField({ control = "h-10" }: { control?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="skeleton h-4 w-24" />
      <div className={cn("skeleton w-full", control)} />
    </div>
  )
}
