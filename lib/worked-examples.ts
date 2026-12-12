import { calculateDecision } from "@/src/core/decision"
import type { CalculationInput, CalculationResult } from "@/src/core/types"

/**
 * The homepage "Real verdicts, live" cards.
 *
 * Each card is the calculator's own answer for a fixed set of inputs, computed
 * with the same engine the /api/calculate route runs. The cards used to hold
 * hand-typed figures, and those drifted from the engine: the fridge card said
 * repairing saved $367 while the calculator said $511 for the same inputs.
 * Building them from the engine at render time means a data or model change
 * moves the card and the calculator together.
 */

export type WorkedExampleTone = "repair" | "replace"

export interface WorkedExampleCard {
  context: string
  verdict: string
  tone: WorkedExampleTone
  detail: string
  /** 0 = definitely repair (left), 100 = definitely replace (right). */
  value: number
}

interface WorkedExampleSpec {
  context: string
  input: CalculationInput
}

/**
 * Inputs mirror what a visitor would type into the calculator: Mid-range
 * brand tier, no warranty, Energy Star replacement, metro location.
 */
export const WORKED_EXAMPLE_SPECS: WorkedExampleSpec[] = [
  {
    context: "$260 fan motor · 5-yr refrigerator · Chicago",
    input: {
      category: "refrigerator_freestanding",
      brandTier: "mid",
      ageYears: 5,
      repairQuote: 260,
      faultComponent: "evaporator_fan_motor",
      underWarranty: false,
      energyStarReplacement: true,
      location: { metro: "chicago" },
    },
  },
  {
    context: "$690 bearing job · 13-yr washer · Boston",
    input: {
      category: "washer_frontload",
      brandTier: "mid",
      ageYears: 13,
      repairQuote: 690,
      faultComponent: "drum_bearing",
      underWarranty: false,
      energyStarReplacement: true,
      location: { metro: "boston" },
    },
  },
  {
    context: "$230 repair · 7-yr dryer · Atlanta",
    input: {
      category: "dryer",
      brandTier: "mid",
      ageYears: 7,
      repairQuote: 230,
      underWarranty: false,
      energyStarReplacement: true,
      location: { metro: "atlanta" },
    },
  },
]

const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`

function horizon(n: number) {
  const r = Math.round(n * 10) / 10
  return `${r} year${Math.abs(r - 1) < 0.05 ? "" : "s"}`
}

/**
 * Turn one engine result into the card's verdict line, detail line and gauge.
 * Verdict and gauge come straight from the engine. A suppressed result has no
 * verdict to show, so it fails the build instead of inventing a card.
 */
export function toCard(context: string, result: CalculationResult): WorkedExampleCard {
  const { npc } = result
  if (result.verdict === "uncertain" || result.gaugePosition === null) {
    throw new Error(`Worked example has no verdict: ${context}`)
  }
  const replaceWins = result.verdict === "replace"
  const gap = dollars(Math.abs(npc.advantageOfReplacing))
  const over = horizon(npc.horizonYears)
  // The engine marks a close economic call only in its headline copy.
  const close = result.verdictHeadline.startsWith("Lean toward")

  const verdict = close
    ? replaceWins
      ? "Lean toward replacing"
      : "Lean toward repairing"
    : replaceWins
      ? "Replace it"
      : "Repair it"

  const detail = close
    ? `It's close: ${gap} apart over ${over}.`
    : replaceWins
      ? `Replacing saves ${gap} over ${over}.`
      : `Keeping it costs ${gap} less over ${over}.`

  return {
    context,
    verdict,
    tone: replaceWins ? "replace" : "repair",
    detail,
    value: result.gaugePosition,
  }
}

export async function buildWorkedExamples(): Promise<WorkedExampleCard[]> {
  return Promise.all(
    WORKED_EXAMPLE_SPECS.map(async (spec) =>
      toCard(spec.context, await calculateDecision(spec.input)),
    ),
  )
}
