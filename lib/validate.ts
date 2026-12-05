/**
 * Input validation for the calculator form. Kept in its own module so the
 * field-level rules are unit-tested directly and the server route can share
 * the same numeric bounds.
 */

/** Ceiling for a plausible out-the-door repair quote, in USD. */
export const QUOTE_MAX = 1_000_000

/**
 * Ceiling for appliance age, in years. Above this the Weibull math overflows
 * (NaN survival probabilities), so the form and the route both refuse it.
 */
export const AGE_MAX = 150

/** Age error copy placeholder — the site has no established message for it. */
export const AGE_ERROR_COPY = "[[COPY: error message for age]]"

/**
 * Strip currency formatting from a pasted quote: everything that is not a
 * digit or the first decimal point.
 */
export function stripQuoteFormatting(value: string): string {
  const digits = value.replace(/[^\d.]/g, "")
  const firstDot = digits.indexOf(".")
  if (firstDot === -1) return digits
  return (
    digits.slice(0, firstDot + 1) +
    digits.slice(firstDot + 1).replace(/\./g, "")
  )
}

export function validateQuote(value: string): string | null {
  if (value.trim() === "") return "Enter the repair quote to get a verdict."
  const n = Number(value)
  if (!Number.isFinite(n)) return "Enter a valid dollar amount."
  if (n <= 0) return "The quote must be greater than $0."
  if (n > QUOTE_MAX) return "The quote must be less than $1,000,000."
  return null
}

/** Blank is valid by design (the engine treats a missing age as unknown). */
export function validateAge(value: string): string | null {
  if (value.trim() === "") return null
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0 || n > AGE_MAX) return AGE_ERROR_COPY
  return null
}
