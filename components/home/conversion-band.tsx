import Link from "next/link"
import { Container } from "@/components/ui/container"
import { buttonVariants } from "@/components/ui/button"

export function ConversionBand() {
  return (
    <section
      id="get-your-verdict"
      className="border-t border-(--color-line) bg-(--color-brand-tint) py-20"
    >
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-balance text-(length:--text-3xl) font-semibold text-(--color-brand-ink)">
            Stop guessing. Get your verdict.
          </h2>
          <p className="mt-3 text-pretty text-(length:--text-base) leading-relaxed text-(--color-brand-ink)">
            RepairOrReplace converts your appliance category, unit age, and written
            technician quote into a deterministic Net Present Cost verdict backed
            by Weibull lifespan curves, BLS OEWS 49-9031 local wage data, and U.S.
            EIA energy rates. Run the numbers right now for an instant, 100%
            ad-free and lead-wall-free answer that stays on this page.
          </p>
          <div className="mt-8">
            <Link
              href="#calculator-heading"
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Get my verdict
            </Link>
          </div>
          <p className="mt-4 text-(length:--text-sm) text-(--color-brand-ink)">
            Free. No ads on your result. Your answer stays on this page.
          </p>
        </div>
      </Container>
    </section>
  )
}
