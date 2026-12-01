"use client"

import { Badge } from "@/components/ui/badge"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { MotionBox } from "@/components/ui/motion-box"
import { Progress } from "@/components/ui/progress"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { resolveCoverageBadgeVariant } from "@/features/story-player/lib/format-recap"
import type { Scene } from "@/features/wrapped"

export interface BreakdownSceneProps {
  scene: Extract<Scene, { kind: "breakdown" }>
}

export function BreakdownScene({ scene }: BreakdownSceneProps) {
  const maxValue = scene.items.reduce((max, item) => {
    if (typeof item.value === "number" && item.value > max) {
      return item.value
    }
    return max
  }, 0)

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

        <Stack gap="sm">
          {scene.items.map((item) => {
            const numeric = typeof item.value === "number" ? item.value : 0
            const percent = maxValue > 0 ? Math.round((numeric / maxValue) * 100) : 0
            const formatted =
              item.value === null
                ? "Unavailable"
                : new Intl.NumberFormat("en-US").format(item.value)

            return (
              <Surface key={item.label} variant="card" padding="sm">
                <Stack gap="xs">
                  <Flex justify="between" align="center" gap="sm">
                    <Flex gap="xs" align="center" wrap="wrap">
                      <Text size="sm" weight="semibold">
                        {item.label}
                      </Text>
                      {item.coverage !== "complete" && (
                        <Badge variant={resolveCoverageBadgeVariant(item.coverage)}>
                          {item.coverage}
                        </Badge>
                      )}
                    </Flex>
                    <Text size="sm" weight="bold" tabular className="text-primary">
                      {formatted}
                      {item.value !== null && item.unit ? ` ${item.unit}` : ""}
                    </Text>
                  </Flex>
                  <Progress
                    value={percent}
                    aria-label={`${item.label}: ${formatted}`}
                  />
                </Stack>
              </Surface>
            )
          })}
        </Stack>

        <Text size="xs" tone="muted" className="text-center">
          Distinct public contribution categories; events may overlap or exclude private activity.
        </Text>
      </Stack>
    </MotionBox>
  )
}

