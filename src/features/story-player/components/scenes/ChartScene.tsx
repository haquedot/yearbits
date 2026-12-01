"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { BarChart3, Table as TableIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { MotionBox } from "@/components/ui/motion-box"
import { Skeleton } from "@/components/ui/skeleton"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Text } from "@/components/ui/text"
import type { Recap, Scene } from "@/features/wrapped"

const LazyActivityBarChart = dynamic(
  () =>
    import("@/components/ui/activity-chart").then(
      (mod) => mod.ActivityBarChart
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-56 w-full rounded-xl sm:h-64" />,
  }
)

export interface ChartSceneProps {
  recap: Recap
  scene: Extract<Scene, { kind: "chart" }>
}

export function ChartScene({ recap, scene }: ChartSceneProps) {
  const [showTable, setShowTable] = React.useState(false)
  const series = recap.series[scene.seriesId]
  const points = series?.points ?? []

  return (
    <MotionBox preset="stagger">
      <Stack gap="md">
        <Stack gap="xs" align="center" className="text-center">
          <Heading level={2} size="h2">
            {scene.title}
          </Heading>
          {scene.subtitle && (
            <Text size="sm" tone="muted" className="max-w-lg">
              {scene.subtitle}
            </Text>
          )}
        </Stack>

        <Surface variant="card" padding="md">
          <Stack gap="sm">
            <Flex justify="between" align="center" gap="sm" wrap="wrap">
              <Text size="xs" weight="semibold" tone="muted">
                {series?.label ?? "Activity series (UTC)"}
              </Text>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowTable((prev) => !prev)}
                aria-pressed={showTable}
                className="gap-1.5"
              >
                {showTable ? (
                  <BarChart3 className="size-3.5" aria-hidden="true" />
                ) : (
                  <TableIcon className="size-3.5" aria-hidden="true" />
                )}
                <Text as="span" size="xs" weight="medium">
                  {showTable ? "Show chart" : "Show data table"}
                </Text>
              </Button>
            </Flex>

            {series ? (
              showTable ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead>Contributions</TableHead>
                      <TableHead>Coverage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {points.map((point) => (
                      <TableRow key={point.x}>
                        <TableCell>{point.x}</TableCell>
                        <TableCell>
                          {point.y === null
                            ? "Upcoming"
                            : new Intl.NumberFormat("en-US").format(point.y)}
                        </TableCell>
                        <TableCell>
                          {point.y === null ? "Future UTC" : "Observed"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <LazyActivityBarChart
                  points={points}
                  label={`${series.label} bar chart for ${recap.profile.username}`}
                />
              )
            ) : (
              <Text size="sm" tone="muted">
                Chart data is unavailable for this recap.
              </Text>
            )}
          </Stack>
        </Surface>
      </Stack>
    </MotionBox>
  )
}

