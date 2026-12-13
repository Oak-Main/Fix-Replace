"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const ATTRIBUTION_OPTIONS: ReadonlyArray<{ label: string; source: string }> = [
  { label: "ChatGPT", source: "chatgpt" },
  { label: "Claude", source: "claude" },
  { label: "Perplexity", source: "perplexity" },
  { label: "Google AI", source: "google_ai" },
  { label: "Search", source: "search" },
  { label: "Reddit", source: "reddit" },
]

/**
 * Stateless, zero-PII 1-tap dark-funnel attribution poll rendered directly
 * beneath the verdict card. Uses no cookies, no storage, and never blocks UI.
 */
export function AttributionPoll() {
  const [selected, setSelected] = React.useState<string | null>(null)

  function handleVote(source: string) {
    if (selected !== null) return
    setSelected(source)

    try {
      const pagePath =
        typeof window !== "undefined" ? window.location.pathname : "/"
      void fetch("/_aeo/attribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, page_path: pagePath }),
        keepalive: true,
      }).catch(() => {
        // Non-blocking telemetry: ignore network or offline errors silently.
      })
    } catch {
      // Non-blocking telemetry: ignore serialization/runtime errors silently.
    }
  }

  return (
    <div
      role="region"
      aria-label="How did you find this verdict?"
      className="flex flex-col gap-3 rounded-(--radius-md) border border-(--color-line) bg-(--color-surface-2) px-4 py-3.5 print:hidden sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-(length:--text-xs) font-medium text-(--color-body)">
        {selected
          ? "Thanks — recorded anonymously with zero cookies or personal data."
          : "How did you find this verdict?"}
      </p>
      <div
        role="group"
        aria-label="Discovery source"
        className="flex flex-wrap items-center gap-1.5"
      >
        {ATTRIBUTION_OPTIONS.map((option) => {
          const active = selected === option.source
          return (
            <button
              key={option.source}
              type="button"
              disabled={selected !== null}
              aria-pressed={active}
              onClick={() => handleVote(option.source)}
              className={cn(
                "rounded-(--radius-pill) border px-2.5 py-1 text-(length:--text-xs) font-medium transition-colors [transition-duration:var(--duration-fast)]",
                "focus-visible:outline-2 focus-visible:outline-(--color-ring)",
                active
                  ? "border-(--color-brand) bg-(--color-brand-tint) text-(--color-brand-ink)"
                  : selected !== null
                    ? "border-(--color-line) bg-(--color-surface) text-(--color-muted) opacity-60"
                    : "cursor-pointer border-(--color-line) bg-(--color-surface) text-(--color-ink) hover:border-(--color-brand) hover:text-(--color-brand-ink)",
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
