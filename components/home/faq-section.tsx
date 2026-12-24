import Link from "next/link"
import { Container } from "@/components/ui/container"

/**
 * Exported so app/page.tsx can emit the matching FAQPage JSON-LD from the
 * same source. Structured data must mirror the visible copy exactly — never
 * retype these strings into the page.
 */
export const FAQS = [
  {
    q: "Is this really free?",
    a: "Yes. No sign-up, no paywall, no email gate. The verdict appears instantly on this page. The shop links under the result are plain links that pay us nothing today. If that changes, the page will say so.",
  },
  {
    q: "How accurate is the verdict?",
    a: "It is an estimate. Repair wages come from BLS and energy prices from EIA. Lifespans, part costs and appliance prices are our own estimates, and lifespans are checked against the InterNACHI chart. Every result includes a confidence score and shows every assumption. When the data can't support a confident answer, we say so.",
  },
  {
    q: "What if my appliance isn't listed?",
    a: "We cover the 12 major household appliance types that account for most repair-or-replace decisions. If yours isn't listed, the math won't be accurate — we'd rather not guess.",
  },
  {
    q: "Do you store my information?",
    a: "No. Your entries are sent to our server to work out the answer and are not saved. Google Analytics counts visits, finished verdicts and shop clicks, never what you typed. Visitors in Europe and the UK are asked first. The privacy policy names every tool we use.",
  },
  {
    q: "Can I trust the repair cost estimates?",
    a: "They are our estimates, adjusted by local repair wages, and every repair is different. Use the verdict as a starting point, then get a second quote if the numbers are close. We show you exactly how we calculated everything.",
  },
  {
    q: "What about recalls?",
    a: "Enter a brand and model, or the barcode, and we search federal recall notices. A barcode match changes the verdict, because the manufacturer must offer a free remedy. A brand or model match gives you the notices to check. No match never means the appliance is clear.",
  },
]

export function FaqSection() {
  return (
    <section
      id="frequently-asked-questions"
      className="border-t border-(--color-line) bg-(--color-canvas) py-20"
    >
      <Container>
        <div className="mx-auto max-w-3xl">
          <h2 className="text-balance text-center text-(length:--text-3xl) font-semibold text-(--color-ink)">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-center text-pretty text-(length:--text-sm) leading-relaxed text-(--color-body)">
            These answers explain how RepairOrReplace computes ad-free,
            lead-wall-free appliance verdicts from Weibull reliability curves,
            BLS OEWS 49-9031 metro wages, U.S. EIA energy rates, and live CPSC
            safety recall lookups without storing your personal inputs or gating
            your financial result behind a signup form.
          </p>

          <div className="mt-10 space-y-4">
            {FAQS.map((f) => (
              <details
                key={f.q}
                className="group rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 text-(length:--text-base) font-semibold text-(--color-ink) transition-colors hover:text-(--color-brand)">
                  {f.q}
                  <span
                    className="shrink-0 text-(length:--text-xl) text-(--color-muted) transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <div className="border-t border-(--color-line) p-5 pt-4">
                  <p className="text-(length:--text-sm) leading-relaxed text-(--color-body)">
                    {f.a}
                  </p>
                </div>
              </details>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/methodology"
              className="text-(length:--text-sm) font-medium text-(--color-brand) underline decoration-1 underline-offset-2 hover:text-(--color-brand-strong)"
            >
              Read the full methodology →
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}
