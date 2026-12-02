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
  unknown: "bg-heatmap-unknown ring-1 ring-inset ring-border",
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

function chunkIntoWeeks(points: readonly SeriesPoint[]): SeriesPoint[][] {
  const weeks: SeriesPoint[][] = []
  for (let i = 0; i < points.length; i += 7) {
    weeks.push(points.slice(i, i + 7))
  }
  return weeks
}

function computeWeekMonthLabels(weeks: readonly SeriesPoint[][]): string[] {
  if (weeks.length < 4) {
    return []
  }
  let lastMonth = -1
  return weeks.map((week) => {
    const firstDate = week[0]?.x ?? ""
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
 * Fits all weeks cleanly inside the available container width with zero horizontal scrollbar.
 */
export function Heatmap({
  points,
  label,
  summaryText,
  className,
}: HeatmapProps) {
  const weeks = chunkIntoWeeks(points)
  const monthLabels = computeWeekMonthLabels(weeks)
  const showAxes = weeks.length >= 4
  const weekCount = Math.max(weeks.length, 1)

  return (
    <div
      data-slot="heatmap"
      role="region"
      aria-label={label}
      className={cn("flex w-full flex-col gap-2.5 sm:gap-3", className)}
    >
      <div
        aria-label={`${label} calendar grid`}
        className="w-full overflow-hidden rounded-lg outline-none"
      >
        <div className="flex w-full flex-col gap-1 sm:gap-1.5">
          {showAxes && (
            <div
              className="grid w-full gap-[1px] pl-6 sm:gap-[2px] sm:pl-8 lg:gap-[3px]"
              style={{
                gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
              }}
              aria-hidden="true"
            >
              {weeks.map((week, idx) => (
                <div
                  key={week[0]?.x ?? `m-${idx}`}
                  className="min-w-0 overflow-visible whitespace-nowrap text-[8px] leading-none font-medium text-muted-foreground sm:text-[10px]"
                >
                  {monthLabels[idx] || ""}
                </div>
              ))}
            </div>
          )}

          <div className="flex w-full items-stretch gap-1 sm:gap-2">
            {showAxes && (
              <div
                className="grid w-5 shrink-0 grid-rows-7 gap-[1px] text-[8px] leading-none font-medium text-muted-foreground sm:w-6 sm:gap-[2px] sm:text-[10px] lg:gap-[3px]"
                aria-hidden="true"
              >
                <span />
                <span className="flex items-center">Mon</span>
                <span />
                <span className="flex items-center">Wed</span>
                <span />
                <span className="flex items-center">Fri</span>
                <span />
              </div>
            )}

            <div
              role="grid"
              aria-label={label}
              className="grid w-full min-w-0 flex-1 gap-[1px] sm:gap-[2px] lg:gap-[3px]"
              style={{
                gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
              }}
            >
              {weeks.map((week, weekIndex) => (
                <div
                  key={week[0]?.x ?? `week-${weekIndex}`}
                  role="row"
                  className="grid min-w-0 grid-rows-7 gap-[1px] sm:gap-[2px] lg:gap-[3px]"
                >
                  {week.map((point) => {
                    const level = resolveLevel(point)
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
                        className={cn(
                          "aspect-square w-full min-w-0 rounded-[1.5px] transition-transform sm:rounded-[3px]",
                          levelClassMap[level]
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

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground sm:text-xs">
        <p>{summaryText}</p>
        <div className="flex items-center gap-1 sm:gap-1.5" aria-hidden="true">
          <span>Less</span>
          <span className="size-2 rounded-[2px] bg-heatmap-0 sm:size-2.5" />
          <span className="size-2 rounded-[2px] bg-heatmap-1 sm:size-2.5" />
          <span className="size-2 rounded-[2px] bg-heatmap-2 sm:size-2.5" />
          <span className="size-2 rounded-[2px] bg-heatmap-3 sm:size-2.5" />
          <span className="size-2 rounded-[2px] bg-heatmap-4 sm:size-2.5" />
          <span>More</span>
          <span className="ml-1.5 size-2 rounded-[2px] border border-dashed border-border bg-heatmap-unknown sm:ml-2 sm:size-2.5" />
          <span>Unknown</span>
        </div>
      </div>
    </div>
  )
}
