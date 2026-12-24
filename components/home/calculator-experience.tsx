"use client"

import * as React from "react"
import type { Catalog } from "@/lib/catalog"
import type { CalculatePayload, CalculateResponse } from "@/lib/result"
import { track } from "@/lib/analytics"
import { postCalculate } from "@/lib/result"
import { CalculatorCard } from "@/components/home/calculator-card"
import { ResultDocument } from "@/components/result/result-document"
import { ResultError } from "@/components/result/result-error"

type Phase =
  | { name: "form" }
  | { name: "submitting"; payload: CalculatePayload }
  | { name: "result"; payload: CalculatePayload; result: CalculateResponse }
  | { name: "error"; payload: CalculatePayload; error: unknown }

/**
 * Owns the calculator's submit → result/error state machine. The form stays
 * mounted (so inputs are never lost); the result renders below it at full width. Focus moves
 * to the verdict headline on success and to the error heading on failure, and a
 * single polite live region announces outcomes. The submit button relabels to
 * "Recalculate" only after a success — never after a failure.
 */
export function CalculatorExperience({
  initialCatalog,
  intro,
  background,
}: {
  initialCatalog?: Catalog
  /** Headline shown before the form. The result spans both columns below. */
  intro?: React.ReactNode
  /** Sources and examples: after the form on phones, under the headline on desktop. */
  background?: React.ReactNode
}) {
  const [phase, setPhase] = React.useState<Phase>({ name: "form" })
  const [announcement, setAnnouncement] = React.useState("")
  // The last successfully computed result. Kept through failures so an error
  // never wipes a valid verdict off the page.
  const [lastResult, setLastResult] = React.useState<{
    payload: CalculatePayload
    result: CalculateResponse
  } | null>(null)

  const headlineRef = React.useRef<HTMLHeadingElement>(null)
  const errorRef = React.useRef<HTMLHeadingElement>(null)
  const resultRegionRef = React.useRef<HTMLDivElement>(null)

  const announce = React.useCallback((msg: string) => {
    // Clear then set so repeated identical messages re-announce.
    setAnnouncement("")
    requestAnimationFrame(() => setAnnouncement(msg))
  }, [])

  async function runCalculation(
    payload: CalculatePayload,
  ): Promise<CalculateResponse | null> {
    // Ignore a re-submit while a request is in flight (Enter key can re-fire
    // the form even while the button is disabled).
    if (phase.name === "submitting") return null
    setPhase({ name: "submitting", payload })
    try {
      const result = await postCalculate(payload)
      setLastResult({ payload, result })
      setPhase({ name: "result", payload, result })
      track("verdict_completed", { verdict: result.verdict })
      return result
    } catch (error) {
      setPhase({ name: "error", payload, error })
      return null
    }
  }

  // Focus management: move focus to the verdict headline on success, to the
  // error heading on failure — a keyboard user must not re-tab the whole form.
  React.useEffect(() => {
    if (phase.name === "result") {
      announce(`Verdict: ${phase.result.verdictHeadline}`)
      // Scroll the result into view, then focus the headline.
      resultRegionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      headlineRef.current?.focus({ preventScroll: true })
    } else if (phase.name === "error") {
      announce("Something went wrong. See the message below the form.")
      resultRegionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      errorRef.current?.focus({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  function handleRetry() {
    if (phase.name === "error") runCalculation(phase.payload)
  }

  function handleAddModel() {
    // Open the recall section and focus its first field.
    const details = document.getElementById("advanced-recall")
    if (details instanceof HTMLDetailsElement) details.open = true
    document.getElementById("brand")?.focus()
  }

  const hasResult = phase.name === "result"

  return (
    <div className="flex flex-col gap-6">
      {/* Pre-existing polite live region — always in the DOM. */}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {/* On a phone: headline, calculator, then the background. On a wide
          screen the background sits under the headline, beside the form. */}
      <div className="grid grid-cols-1 items-start gap-x-12 gap-y-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-y-8">
        {intro}
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <CalculatorCard
            initialCatalog={initialCatalog}
            onSubmit={runCalculation}
            submitting={phase.name === "submitting"}
            submitted={hasResult}
          />
        </div>
        {background}
      </div>

      <div ref={resultRegionRef} className="scroll-mt-24">
        {phase.name === "result" && (
          <ResultDocument
            ref={headlineRef}
            result={phase.result}
            payload={phase.payload}
            onAddModel={handleAddModel}
          />
        )}
        {phase.name === "error" && (
          <>
            <ResultError ref={errorRef} error={phase.error} onRetry={handleRetry} />
            {lastResult && (
              <div className="mt-6">
                <ResultDocument
                  ref={headlineRef}
                  result={lastResult.result}
                  payload={lastResult.payload}
                  onAddModel={handleAddModel}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
