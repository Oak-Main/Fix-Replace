"use client"

import * as React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  mustAskFirst,
  OPEN_CHOICES_EVENT,
  readChoice,
  saveChoice,
  startAnalytics,
  stopAnalytics,
  visitorCountry,
  type AnalyticsChoice,
} from "@/lib/analytics"

/** Loads Google Analytics where allowed, and asks first where it must. */
export function Analytics() {
  const [asking, setAsking] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    const choice = readChoice()
    if (choice === "granted") startAnalytics()
    else if (choice === null) {
      void visitorCountry().then((country) => {
        if (cancelled) return
        if (mustAskFirst(country)) setAsking(true)
        else startAnalytics()
      })
    }
    const open = () => setAsking(true)
    window.addEventListener(OPEN_CHOICES_EVENT, open)
    return () => {
      cancelled = true
      window.removeEventListener(OPEN_CHOICES_EVENT, open)
    }
  }, [])

  function answer(choice: AnalyticsChoice) {
    saveChoice(choice)
    if (choice === "granted") startAnalytics()
    else stopAnalytics()
    setAsking(false)
  }

  if (!asking) return null

  return (
    <section
      aria-label="Analytics choice"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-(--radius-lg) border border-(--color-line-strong) bg-(--color-surface) p-4 shadow-(--shadow-md) print:hidden"
    >
      <p className="text-pretty text-(length:--text-sm) leading-relaxed text-(--color-body)">
        May we use Google Analytics cookies to count visits? We never send what you type.{" "}
        <Link href="/privacy" className="text-(--color-brand) underline underline-offset-2">
          Privacy policy
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button variant="outline" className="h-11" onClick={() => answer("denied")}>
          No thanks
        </Button>
        <Button variant="outline" className="h-11" onClick={() => answer("granted")}>
          Allow
        </Button>
      </div>
    </section>
  )
}

export function AnalyticsChoicesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_CHOICES_EVENT))}
      className="w-fit cursor-pointer rounded-[3px] py-1 underline decoration-1 underline-offset-2 transition-colors hover:text-(--color-ink)"
    >
      Analytics choices
    </button>
  )
}
