"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import type { SeriesPoint } from "@/features/wrapped/contracts/recap"
import { cn } from "@/lib/utils"

export interface ActivityBarChartProps {
  points: readonly SeriesPoint[]
  label: string
  valueLabel?: string
  className?: string
}

/**
 * Shared accessible monthly/categorical bar chart built with shadcn Chart + Recharts
 * using Yearbits semantic chart tokens.
 */
export function ActivityBarChart({
  points,
  label,
  valueLabel = "Contributions",
  className,
}: ActivityBarChartProps) {
  const chartConfig = {
    value: { label: valueLabel, color: "var(--chart-1)" },
  } satisfies ChartConfig
  const data = React.useMemo(
    () =>
      points.map((point) => ({
        label: point.x,
        value: point.y,
        status: point.level ?? (point.y === null ? "future" : "observed"),
      })),
    [points]
  )

  return (
    <div
      data-slot="activity-bar-chart"
      role="region"
      aria-label={label}
      className={cn("w-full", className)}
    >
      <ChartContainer
        config={chartConfig}
        initialDimension={{ width: 320, height: 220 }}
        className="h-56 w-full sm:h-64"
      >
        <BarChart
          data={data}
          margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            fontSize={12}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            width={40}
            fontSize={12}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)", opacity: 0.45 }}
            content={<ChartTooltipContent hideIndicator />}
          />
          <Bar
            isAnimationActive={false}
            dataKey="value"
            fill="var(--color-value)"
            radius={[6, 6, 2, 2]}
            maxBarSize={36}
          />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
