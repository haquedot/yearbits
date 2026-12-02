"use client"

import { Info } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { AnimatedCounter, MotionBox } from "@/components/ui/motion-box"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import {
  formatMetricSourceLabel,
  formatMetricValue,
  pickMetrics,
  resolveCoverageBadgeVariant,
} from "@/features/story-player/lib/format-recap"
import type { Recap, Scene } from "@/features/wrapped"

export interface MetricSceneProps {
  recap: Recap
  scene: Extract<Scene, { kind: "metric" }>
}

export function MetricScene({ recap, scene }: MetricSceneProps) {
  const metrics = pickMetrics(recap, scene.metricIds)
  const isHeroSingleMetric = metrics.length === 1

  return (
    <MotionBox preset="stagger">
      <Stack gap="lg">
        <Stack gap="xs" align="center" className="text-center">
          <Heading level={2} size="h2">
            {scene.title}
          </Heading>
          {scene.subtitle && (
            <Text size="sm" tone="muted" className="max-w-md">
              {scene.subtitle}
            </Text>
          )}
        </Stack>

        {isHeroSingleMetric ? (
          <Surface variant="elevated" padding="lg" className="text-center">
            <Stack gap="sm" align="center">
              <Badge
                variant={resolveCoverageBadgeVariant(metrics[0].coverage)}
              >
                {formatMetricSourceLabel(metrics[0].source)}
              </Badge>
              <Heading
                level={3}
                size="display"
                tabular
                className="text-primary"
              >
                {typeof metrics[0].value === "number" ? (
                  <AnimatedCounter value={metrics[0].value} />
                ) : (
                  formatMetricValue(metrics[0])
                )}
              </Heading>
              <Text size="base" weight="semibold">
                {metrics[0].label}
              </Text>
              <Flex gap="xs" justify="center" align="center">
                <Info className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <Text size="xs" tone="muted" className="max-w-md">
                  {metrics[0].definition}
                </Text>
              </Flex>
            </Stack>
          </Surface>
        ) : (
          <Grid columns={metrics.length >= 3 ? 3 : 2} gap="md">
            {metrics.map((metric) => (
              <Surface
                key={metric.id}
                variant="card"
                padding="md"
                className="flex flex-col justify-between gap-2"
              >
                <Stack gap="xs">
                  <Flex justify="between" align="center" gap="xs">
                    <Text size="xs" weight="semibold" tone="muted">
                      {metric.label}
                    </Text>
                    {metric.coverage !== "complete" && (
                      <Badge
                        variant={resolveCoverageBadgeVariant(metric.coverage)}
                      >
                        {metric.coverage}
                      </Badge>
                    )}
                  </Flex>
                  <Heading level={3} size="h2" tabular className="break-words text-primary">
                    {typeof metric.value === "number" &&
                    Number.isInteger(metric.value) ? (
                      <AnimatedCounter value={metric.value} />
                    ) : (
                      formatMetricValue(metric)
                    )}
                    {metric.value !== null && metric.unit ? (
                      <Text
                        as="span"
                        size="sm"
                        weight="medium"
                        tone="muted"
                        className="ml-1.5"
                      >
                        {metric.unit}
                      </Text>
                    ) : null}
                  </Heading>
                </Stack>
                <Text size="xs" tone="muted">
                  {metric.definition}
                </Text>
              </Surface>
            ))}
          </Grid>
        )}
      </Stack>
    </MotionBox>
  )
}

