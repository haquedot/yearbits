"use client"

import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
import { MotionBox } from "@/components/ui/motion-box"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import {
  formatMetricValue,
  pickMetrics,
} from "@/features/story-player/lib/format-recap"
import type { Recap, Scene } from "@/features/wrapped"

export interface HeatmapSceneProps {
  recap: Recap
  scene: Extract<Scene, { kind: "heatmap" }>
}

export function HeatmapScene({ recap, scene }: HeatmapSceneProps) {
  const series = recap.series[scene.seriesId]
  const companionMetrics = scene.metricIds
    ? pickMetrics(recap, scene.metricIds)
    : []

  const counts = React.useMemo(() => {
    const points = series?.points ?? []
    let observed = 0
    let active = 0
    let unknown = 0
    let future = 0

    for (const point of points) {
      if (point.level === "unknown" || (point.y === null && point.level !== "future")) {
        unknown += 1
      } else if (point.level === "future") {
        future += 1
      } else {
        observed += 1
        if ((point.y ?? 0) > 0) {
          active += 1
        }
      }
    }

    return { observed, active, unknown, future }
  }, [series])

  const summaryText =
    counts.unknown > 0 || counts.future > 0
      ? `${counts.active} active days across ${counts.observed} observed days (${counts.unknown} unknown, ${counts.future} upcoming UTC days).`
      : `${counts.active} active days across ${counts.observed} observed UTC days.`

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

        {companionMetrics.length > 0 && (
          <Flex gap="sm" justify="center" wrap="wrap">
            {companionMetrics.map((metric) => (
              <Badge key={metric.id} variant="secondary" className="gap-1.5 px-3 py-1">
                <Text as="span" size="xs" weight="semibold" tabular>
                  {formatMetricValue(metric)}
                </Text>
                <Text as="span" size="xs" tone="muted">
                  {metric.label}
                </Text>
              </Badge>
            ))}
          </Flex>
        )}

        <Surface variant="card" padding="sm" className="rounded-2xl p-2.5 sm:p-4">
          {series ? (
            <Heatmap
              points={series.points}
              label={`${series.label} heatmap for ${recap.profile.username}`}
              summaryText={summaryText}
            />
          ) : (
            <Text size="sm" tone="muted">
              Daily activity series is unavailable for this recap.
            </Text>
          )}
        </Surface>
      </Stack>
    </MotionBox>
  )
}

