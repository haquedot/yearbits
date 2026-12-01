"use client"

import { AlertTriangle, CalendarRange, Info } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { MotionBox } from "@/components/ui/motion-box"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import type { Recap, Scene } from "@/features/wrapped"

export interface MessageSceneProps {
  recap: Recap
  scene: Extract<Scene, { kind: "message" }>
}

export function MessageScene({ recap, scene }: MessageSceneProps) {
  const isWarning = scene.tone === "warning"

  return (
    <MotionBox preset="scaleIn">
      <Surface variant="elevated" padding="lg">
        <Stack gap="md" align="center" className="text-center">
          <Surface variant="secondary" padding="sm" className="rounded-full">
            {isWarning ? (
              <AlertTriangle className="size-6 text-primary" aria-hidden="true" />
            ) : (
              <Info className="size-6 text-primary" aria-hidden="true" />
            )}
          </Surface>

          <Stack gap="xs" align="center" className="max-w-md">
            <Heading level={2} size="h2">
              {scene.title}
            </Heading>
            <Text size="sm" tone="muted">
              {scene.description}
            </Text>
          </Stack>

          {recap.warnings.length > 0 && (
            <Alert className="max-w-md text-left">
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertTitle>Period note</AlertTitle>
              <AlertDescription>{recap.warnings[0]}</AlertDescription>
            </Alert>
          )}

          <Flex gap="sm" justify="center" wrap="wrap" className="pt-1">
            <AppLink
              href={`/${recap.platform}`}
              variant="secondary"
              size="sm"
              className="gap-1.5"
            >
              <CalendarRange className="size-4" aria-hidden="true" />
              <Text as="span" size="xs" weight="semibold">
                Select Another Year
              </Text>
            </AppLink>
          </Flex>
        </Stack>
      </Surface>
    </MotionBox>
  )
}

