import * as React from "react"

import type { SeriesPoint } from "@/features/wrapped/contracts/recap"
import { cn } from "@/lib/utils"

export interface HeatmapProps {
  points: readonly SeriesPoint[]
  label: string
  summaryText: string
  className?: string
}

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

const levelClassMap: Record<
  NonNullable<SeriesPoint["level"]>,
  string
> = {
  0: "bg-heatmap-0",
  1: "bg-heatmap-1",
  2: "bg-heatmap-2",
  3: "bg-heatmap-3",
  4: "bg-heatmap-4",
  unknown: "bg-heatmap-unknown border border-dashed border-border",
  future: "bg-heatmap-future opacity-55",
}

function resolveLevel(point: SeriesPoint): NonNullable<SeriesPoint["level"]> {
  if (point.level !== undefined) {
    return point.level
  }
  if (point.y === null) {
    return "unknown"
  }
  if (point.y <= 0) {
    return 0
  }
  if (point.y <= 2) {
    return 1
  }
  if (point.y <= 5) {
    return 2
  }
  if (point.y <= 9) {
    return 3
  }
  return 4
}

/**
 * Aligns daily UTC calendar points into Sunday-first 7-day columns so every date
 * lands on its true calendar weekday row (Sun=0 .. Sat=6).
 */
export function alignCalendarWeeks(
  points: readonly SeriesPoint[]
): (SeriesPoint | null)[][] {
  if (points.length === 0) {
    return []
  }

  let leadingEmptyDays = 0
  const firstDate = points[0]?.x ?? ""
  if (/^\d{4}-\d{2}-\d{2}$/.test(firstDate) && points.length >= 4) {
    const dayOfWeek = new Date(`${firstDate}T00:00:00Z`).getUTCDay()
    if (Number.isInteger(dayOfWeek) && dayOfWeek >= 0 && dayOfWeek <= 6) {
      leadingEmptyDays = dayOfWeek
    }
  }

  const slots: (SeriesPoint | null)[] = [
    ...Array<null>(leadingEmptyDays).fill(null),
    ...points,
  ]
  const weeks: (SeriesPoint | null)[][] = []
  for (let i = 0; i < slots.length; i += 7) {
    weeks.push(slots.slice(i, i + 7))
  }
  return weeks
}

/**
 * Computes monotonically increasing red density (%) per commit count using log scaling
 * so 1 commit vs 15 commits vs peak count always show distinct shades of the same red hue.
 */
export function computeCommitDensityPercent(
  count: number,
  maxCount: number
): number {
  if (count <= 0) {
    return 0
  }
  const denominator = Math.log1p(Math.max(2, maxCount))
  const ratio = Math.min(1, Math.max(0, Math.log1p(count) / denominator))
  return Math.round(16 + 84 * ratio)
}

export function computeWeekMonthLabels(
  weeks: readonly (SeriesPoint | null)[][]
): string[] {
  if (weeks.length < 4) {
    return []
  }
  let lastMonth = -1
  return weeks.map((week) => {
    const firstReal = week.find((slot): slot is SeriesPoint => slot !== null)
    const firstDate = firstReal?.x ?? ""
    const match = /^\d{4}-(\d{2})-\d{2}$/.exec(firstDate)
    if (!match) {
      return ""
    }
    const monthIndex = Number(match[1]) - 1
    if (monthIndex >= 0 && monthIndex < 12 && monthIndex !== lastMonth) {
      lastMonth = monthIndex
      return MONTH_SHORT_NAMES[monthIndex]
    }
    return ""
  })
}

/**
 * Shared accessible contribution/activity heatmap primitive.
 * Aligns dates accurately to Sun–Sat UTC weekday rows and scales color density continuously by commit count.
 */
export function Heatmap({
  points,
  label,
  summaryText,
  className,
}: HeatmapProps) {
  const weeks = alignCalendarWeeks(points)
  const monthLabels = computeWeekMonthLabels(weeks)
  const showAxes = weeks.length >= 4
  const maxCount = points.reduce(
    (max, point) => (typeof point.y === "number" && point.y > max ? point.y : max),
    0
  )

  return (
    <div
      data-slot="heatmap"
      role="region"
      aria-label={label}
      className={cn("flex flex-col gap-3", className)}
    >
      <div
        tabIndex={0}
        aria-label={`${label} scrollable grid`}
        className="overflow-x-auto rounded-lg pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className="flex w-max flex-col gap-1.5">
          {showAxes && (
            <div className="flex flex-row gap-1 pl-9" aria-hidden="true">
              {weeks.map((week, idx) => (
                <div
                  key={week.find(Boolean)?.x ?? `m-${idx}`}
                  className="w-3 shrink-0 overflow-visible text-[10px] leading-none font-medium text-muted-foreground"
                >
                  {monthLabels[idx] || ""}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-row items-start gap-2">
            {showAxes && (
              <div
                className="flex w-7 shrink-0 flex-col gap-1 text-[10px] leading-3 font-medium text-muted-foreground"
                aria-hidden="true"
              >
                <span className="h-3" />
                <span className="h-3">Mon</span>
                <span className="h-3" />
                <span className="h-3">Wed</span>
                <span className="h-3" />
                <span className="h-3">Fri</span>
                <span className="h-3" />
              </div>
            )}

            <div
              role="grid"
              aria-label={label}
              className="flex w-max flex-row gap-1"
            >
              {weeks.map((week, weekIndex) => (
                <div
                  key={week.find(Boolean)?.x ?? `week-${weekIndex}`}
                  role="row"
                  className="flex flex-col gap-1"
                >
                  {week.map((point, rowIndex) => {
                    if (!point) {
                      return (
                        <div
                          key={`spacer-${weekIndex}-${rowIndex}`}
                          aria-hidden="true"
                          className="size-3"
                        />
                      )
                    }

                    const level = resolveLevel(point)
                    const isPositiveCount =
                      typeof point.y === "number" &&
                      point.y > 0 &&
                      level !== "unknown" &&
                      level !== "future"
                    const density = isPositiveCount
                      ? computeCommitDensityPercent(point.y!, maxCount)
                      : null

                    const description =
                      point.label ??
                      (level === "unknown"
                        ? `${point.x}: coverage unknown`
                        : level === "future"
                          ? `${point.x}: upcoming date`
                          : `${point.x}: ${point.y ?? 0} contributions`)

                    return (
                      <div
                        key={point.x}
                        role="gridcell"
                        title={description}
                        aria-label={description}
                        data-heatmap-level={level}
                        style={
                          density !== null
                            ? ({
                                "--heatmap-density": `${density}%`,
                              } as React.CSSProperties)
                            : undefined
                        }
                        className={cn(
                          "size-3 rounded-[3px] transition-transform",
                          density !== null
                            ? "heatmap-cell-dense"
                            : levelClassMap[level]
                        )}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>{summaryText}</p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span>Less</span>
          <span className="size-2.5 rounded-[2px] bg-heatmap-0" />
          {[22, 46, 72, 100].map((pct) => (
            <span
              key={pct}
              className="heatmap-cell-dense size-2.5 rounded-[2px]"
              style={{ "--heatmap-density": `${pct}%` } as React.CSSProperties}
            />
          ))}
          <span>More</span>
          <span className="ml-2 size-2.5 rounded-[2px] border border-dashed border-border bg-heatmap-unknown" />
          <span>Unknown</span>
        </div>
      </div>
    </div>
  )
}
