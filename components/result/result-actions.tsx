"use client"

import { Button } from "@/components/ui/button"
import { PrinterIcon } from "lucide-react"

/** Print is the one action that works for everyone; browsers also save it as a PDF. */
export function ResultActions() {
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <Button variant="outline" size="sm" onClick={() => window.print()}>
        <PrinterIcon aria-hidden="true" className="size-4" />
        Print or save as PDF
      </Button>
    </div>
  )
}
