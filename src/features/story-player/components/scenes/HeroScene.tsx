"use client"

import { AlertTriangle, ExternalLink, Play, Sparkles } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { MotionBox } from "@/components/ui/motion-box"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import {
  filterActionableWarnings,
  resolveCoverageBadgeVariant,
  resolveCoverageLabel,
} from "@/features/story-player/lib/format-recap"
import { getPlatformMetadata, type Recap, type Scene } from "@/features/wrapped"

export interface HeroSceneProps {
  recap: Recap
  scene: Extract<Scene, { kind: "hero" }>
  hasStarted: boolean
  onStart: () => void
}

function isTrustedAvatarUrl(url?: string): url is string {
  if (!url) {
    return false
  }
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === "https:" &&
      TRUSTED_AVATAR_HOSTS.some((host) => host === parsed.hostname)
    )
  } catch {
    return false
  }
}

export function HeroScene({
  recap,
  scene,
  hasStarted,
  onStart,
}: HeroSceneProps) {
  const platform = getPlatformMetadata(recap.platform)
  const avatarSrc = isTrustedAvatarUrl(recap.profile.avatarUrl)
    ? recap.profile.avatarUrl
    : undefined
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const coverageLabel = resolveCoverageLabel(
    recap.coverage,
    recap.period.isYearToDate
  )

  return (
    <MotionBox preset="stagger">
      <Stack gap="lg" align="center" className="py-2 text-center">
        <Flex gap="xs" wrap="wrap" justify="center">
          <Badge variant="outline" className="gap-1.5">
            {platform && (
              <PlatformIcon
                name={platform.iconName}
                className="size-3.5 text-primary"
              />
            )}
            <Text as="span" size="xs" weight="semibold">
              {scene.badge ?? `${platform?.name ?? recap.platform} Recap`}
            </Text>
          </Badge>
          <Badge variant={resolveCoverageBadgeVariant(recap.coverage)}>
            {coverageLabel}
          </Badge>
        </Flex>

        <MotionBox preset="scaleIn">
          <Surface variant="elevated" padding="sm" className="rounded-2xl">
            <Avatar className="size-20 sm:size-24">
              {avatarSrc && (
                <AvatarImage
                  src={avatarSrc}
                  alt={`${recap.profile.displayName} avatar`}
                />
              )}
              <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Surface>
        </MotionBox>

        <Stack gap="xs" align="center" className="max-w-lg">
          <Heading level={1} size="h2" className="break-words text-center">
            {scene.title}
          </Heading>
          <Flex gap="xs" align="center" justify="center" wrap="wrap">
            <AppLink
              href={recap.profile.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="ghost"
              size="sm"
              className="gap-1.5 font-mono text-xs text-muted-foreground"
            >
              <Text as="span" size="xs" weight="medium">
                @{recap.profile.username}
              </Text>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </AppLink>
            {scene.subtitle && (
              <Text size="xs" tone="muted">
                · {scene.subtitle}
              </Text>
            )}
          </Flex>
        </Stack>

        {filterActionableWarnings(recap.warnings).length > 0 && (
          <Alert className="max-w-lg text-left">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertTitle>Coverage notice</AlertTitle>
            <AlertDescription>
              {filterActionableWarnings(recap.warnings)[0]}
            </AlertDescription>
          </Alert>
        )}

        <Stack gap="sm" align="center" className="pt-1">
          <Button
            type="button"
            variant="default"
            size="lg"
            onClick={onStart}
            className="gap-2 rounded-full px-6"
          >
            {hasStarted ? (
              <Sparkles className="size-4" aria-hidden="true" />
            ) : (
              <Play className="size-4" aria-hidden="true" />
            )}
            <Text as="span" size="sm" weight="semibold" className="text-primary-foreground">
              {hasStarted ? "Continue Story" : "Start Story"}
            </Text>
          </Button>
          <Text size="xs" tone="muted">
            UTC calendar window: {recap.period.start.slice(0, 10)} to{" "}
            {recap.period.asOf.slice(0, 10)}
          </Text>
        </Stack>
      </Stack>
    </MotionBox>
  )
}

