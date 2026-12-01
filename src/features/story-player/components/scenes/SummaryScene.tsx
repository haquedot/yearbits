"use client"

import { CalendarRange, ExternalLink, RotateCcw, Sparkles } from "lucide-react"

import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
import { MotionBox } from "@/components/ui/motion-box"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import {
  formatIsoDateShort,
  formatMetricValue,
  pickMetrics,
  resolveCoverageBadgeVariant,
  resolveCoverageLabel,
} from "@/features/story-player/lib/format-recap"
import { getPlatformMetadata, type Recap, type Scene } from "@/features/wrapped"

export interface SummarySceneProps {
  recap: Recap
  scene: Extract<Scene, { kind: "summary" }>
  onReplay: () => void
  onSelectYear?: () => void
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

export function SummaryScene({ recap, scene, onReplay }: SummarySceneProps) {
  const platform = getPlatformMetadata(recap.platform)
  const metrics = pickMetrics(recap, scene.metricIds)
  const dailySeries = recap.series.daily
  const avatarSrc = isTrustedAvatarUrl(recap.profile.avatarUrl)
    ? recap.profile.avatarUrl
    : undefined
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"

  return (
    <MotionBox preset="stagger">
      <Stack gap="md">
        <Flex
          direction="responsive-row"
          justify="between"
          align="center"
          gap="sm"
        >
          <Flex gap="sm" align="center">
            <Avatar size="lg">
              {avatarSrc && (
                <AvatarImage
                  src={avatarSrc}
                  alt={`${recap.profile.displayName} avatar`}
                />
              )}
              <AvatarFallback className="font-semibold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <Stack gap="none">
              <Flex gap="xs" align="center" wrap="wrap">
                <Heading level={2} size="h3" className="break-words">
                  {recap.profile.displayName}
                </Heading>
                <AppLink
                  href={recap.profile.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="ghost"
                  size="sm"
                  className="size-8 rounded-full p-0"
                  aria-label={`Open ${recap.profile.username} public GitHub profile`}
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </AppLink>
              </Flex>
              <Text size="xs" tone="muted" className="font-mono">
                @{recap.profile.username} · {recap.period.year} (UTC)
              </Text>
            </Stack>
          </Flex>

          <Flex gap="xs" wrap="wrap">
            {platform && (
              <Badge variant="outline" className="gap-1">
                <PlatformIcon name={platform.iconName} className="size-3" />
                {platform.shortLabel}
              </Badge>
            )}
            <Badge variant={resolveCoverageBadgeVariant(recap.coverage)}>
              {resolveCoverageLabel(recap.coverage, recap.period.isYearToDate)}
            </Badge>
          </Flex>
        </Flex>

        <Stack gap="xs">
          <Heading level={3} size="h2">
            {scene.title}
          </Heading>
          {scene.subtitle && (
            <Text size="xs" tone="muted">
              {scene.subtitle}
            </Text>
          )}
        </Stack>

        {metrics.length > 0 && (
          <Grid columns={metrics.length >= 3 ? 3 : 2} gap="sm">
            {metrics.map((metric) => (
              <Surface key={metric.id} variant="card" padding="sm">
                <Stack gap="none">
                  <Text size="xs" tone="muted">
                    {metric.label}
                  </Text>
                  <Heading level={4} size="h3" tabular className="text-primary">
                    {formatMetricValue(metric)}
                    {metric.value !== null && metric.unit ? (
                      <Text as="span" size="xs" tone="muted" className="ml-1">
                        {metric.unit}
                      </Text>
                    ) : null}
                  </Heading>
                </Stack>
              </Surface>
            ))}
          </Grid>
        )}

        {dailySeries && dailySeries.points.length > 0 && (
          <Surface variant="card" padding="sm">
            <Heatmap
              points={dailySeries.points}
              label={`Annual contribution heatmap summary for ${recap.profile.username}`}
              summaryText={`Public UTC activity through ${recap.period.asOf.slice(0, 10)}.`}
            />
          </Surface>
        )}

        <Surface variant="muted" padding="sm">
          <Flex gap="xs" align="center" justify="between" wrap="wrap">
            <Flex gap="xs" align="center">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              <Text size="xs" tone="muted">
                Static summary route, share links &amp; PNG card export are planned for Phase 04.
              </Text>
            </Flex>
            <Text size="xs" tone="muted" className="font-mono">
              Generated {formatIsoDateShort(recap.generatedAt)}
            </Text>
          </Flex>
        </Surface>

        <Flex gap="sm" justify="center" wrap="wrap" className="pt-1">
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={onReplay}
            className="gap-2 rounded-full px-5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <Text as="span" size="sm" weight="semibold" className="text-primary-foreground">
              Replay Story
            </Text>
          </Button>
          <AppLink
            href={`/${recap.platform}`}
            variant="secondary"
            size="default"
            className="gap-2 rounded-full px-5"
          >
            <CalendarRange className="size-4" aria-hidden="true" />
            <Text as="span" size="sm" weight="semibold">
              Try Another Year or Profile
            </Text>
          </AppLink>
        </Flex>
      </Stack>
    </MotionBox>
  )
}

