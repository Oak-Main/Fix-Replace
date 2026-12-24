"use client"

/**
 * MultiplierDial — SVG gauge that encodes a labor-rate multiplier on a
 * 0.8×–1.3× scale. The arc opens downward and sweeps clockwise over the top:
 * green left of the 1.0× baseline (cheaper than average), amber right of it.
 * The readout sits below the pivot, where the needle never reaches.
 */

import * as React from "react"

const MIN = 0.8
const MAX = 1.3
// SVG angles: 0° is 3 o'clock and they increase clockwise, so 160° → 380°
// starts lower left, passes over the top and ends lower right.
const START_DEG = 160
const TOTAL_DEG = 220
const END_DEG = START_DEG + TOTAL_DEG
const R = 68 // arc radius
const CX = 100
const CY = 96
const NEEDLE_LEN = 52

function degToRad(d: number) {
  return (d * Math.PI) / 180
}

function arcPoint(deg: number, r = R) {
  const rad = degToRad(deg)
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad),
  }
}

/** Map multiplier to arc degree */
function multToDeg(m: number) {
  const t = (m - MIN) / (MAX - MIN)  // 0→1
  return START_DEG + t * TOTAL_DEG
}

/** Clockwise SVG arc path string */
function arcPath(startDeg: number, endDeg: number, r = R) {
  const start = arcPoint(startDeg, r)
  const end = arcPoint(endDeg, r)
  const large = Math.abs(startDeg - endDeg) > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`
}

interface MultiplierDialProps {
  multiplier: number
  /** Metro name for accessible label */
  metroName?: string
  size?: number
  className?: string
}

export function MultiplierDial({
  multiplier,
  metroName = "This metro",
  size = 260,
  className,
}: MultiplierDialProps) {
  const clampedMult = Math.max(MIN, Math.min(MAX, multiplier))
  const needleDeg = multToDeg(clampedMult)
  const baselineDeg = multToDeg(1.0)

  const needleEnd = arcPoint(needleDeg, NEEDLE_LEN)
  const needleBase1 = arcPoint(needleDeg + 90, 7)
  const needleBase2 = arcPoint(needleDeg - 90, 7)

  // Green arc: from START_DEG down to baseline (below-average region)
  const greenPath = arcPath(START_DEG, baselineDeg)
  // Amber arc: from baseline up to END_DEG (above-average region)
  const amberPath = arcPath(baselineDeg, END_DEG)

  const label = `${metroName} labor rate: ${multiplier.toFixed(2)}× national average`

  return (
    <svg
      width={size}
      height={size * 0.78}
      viewBox="0 0 200 156"
      role="img"
      aria-label={label}
      className={className}
    >
      <title>{label}</title>

      {/* Track — full arc */}
      <path
        d={arcPath(START_DEG, END_DEG)}
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={10}
        strokeLinecap="round"
      />

      {/* Green segment (≤ 1.00×) */}
      <path
        d={greenPath}
        fill="none"
        stroke="var(--color-repair)"
        strokeWidth={10}
        strokeLinecap="round"
      />

      {/* Amber segment (> 1.00×) */}
      <path
        d={amberPath}
        fill="none"
        stroke="var(--color-replace)"
        strokeWidth={10}
        strokeLinecap="round"
      />

      {/* Baseline tick */}
      {(() => {
        const inner = arcPoint(baselineDeg, R - 12)
        const outer = arcPoint(baselineDeg, R + 4)
        return (
          <line
            x1={inner.x} y1={inner.y}
            x2={outer.x} y2={outer.y}
            stroke="var(--color-ink)"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.5}
          />
        )
      })()}

      {/* Needle */}
      <polygon
        points={`${needleEnd.x},${needleEnd.y} ${needleBase1.x},${needleBase1.y} ${needleBase2.x},${needleBase2.y}`}
        fill="var(--color-ink)"
      />

      {/* Pivot */}
      <circle cx={CX} cy={CY} r={7.5} fill="var(--color-ink)" />
      <circle cx={CX} cy={CY} r={3} fill="var(--color-canvas)" />

      {/* Scale labels */}
      {[0.8, 0.9, 1.0, 1.1, 1.2, 1.3].map((v) => {
        const d = multToDeg(v)
        const p = arcPoint(d, R + 17)
        return (
          <text
            key={v}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="9"
            fill="var(--color-muted)"
            fontFamily="system-ui, sans-serif"
          >
            {v.toFixed(1)}×
          </text>
        )
      })}

      {/* Centre readout */}
      <text
        x={CX}
        y={CY + 34}
        textAnchor="middle"
        fontSize="20"
        fontWeight="600"
        fill="var(--color-ink)"
        fontFamily="system-ui, sans-serif"
      >
        {multiplier.toFixed(2)}×
      </text>
      <text
        x={CX}
        y={CY + 48}
        textAnchor="middle"
        fontSize="9"
        fill="var(--color-muted)"
        fontFamily="system-ui, sans-serif"
      >
        vs. national
      </text>
    </svg>
  )
}
