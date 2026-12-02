"use client"

import { BarChart2, CalendarRange, ExternalLink, RotateCcw, Sparkles } from "lucide-react"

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
import { AUTHOR_PROFILE, TRUSTED_AVATAR_HOSTS } from "@/config/app"
import {
  buildCanonicalSummaryPath,
  ShareExportActions,
} from "@/features/sharing"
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
  isDemo?: boolean
  appBaseUrl?: string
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

export function SummaryScene({
  recap,
  scene,
  isDemo = false,
  appBaseUrl,
  onReplay,
}: SummarySceneProps) {
  const platform = getPlatformMetadata(recap.platform)
  const metrics = pickMetrics(recap, scene.metricIds)
  const dailySeries = recap.series.daily
  const avatarSrc = isTrustedAvatarUrl(recap.profile.avatarUrl)
    ? recap.profile.avatarUrl
    : undefined
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const summaryHref = buildCanonicalSummaryPath(
    recap.platform,
    recap.profile.username.toLowerCase(),
    recap.period.year
  )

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
              <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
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

        {isDemo ? (
          <Surface variant="muted" padding="sm">
            <Flex gap="xs" align="center" justify="between" wrap="wrap">
              <Flex gap="xs" align="center">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                <Text size="xs" tone="muted">
                  Sample Demo Showcase: enter your GitHub username on Home to unlock sharing, full summary, and PNG card export.
                </Text>
              </Flex>
              <Text size="xs" tone="muted" className="font-mono">
                Demo {formatIsoDateShort(recap.generatedAt)}
              </Text>
            </Flex>
          </Surface>
        ) : (
          <ShareExportActions
            platform={recap.platform}
            username={recap.profile.username}
            displayName={recap.profile.displayName}
            year={recap.period.year}
            isYearToDate={recap.period.isYearToDate}
            appBaseUrl={appBaseUrl}
            recap={recap}
            compact
          />
        )}

        <Flex gap="sm" justify="center" wrap="wrap" className="pt-1">
          {!isDemo && (
            <AppLink
              href={summaryHref}
              variant="secondary"
              size="default"
              className="gap-2 rounded-full px-5"
            >
              <BarChart2 className="size-4" aria-hidden="true" />
              <Text as="span" size="sm" weight="semibold">
                Full Summary
              </Text>
            </AppLink>
          )}
          <Button
            type="button"
            variant={isDemo ? "default" : "outline"}
            size="default"
            onClick={onReplay}
            className="gap-2 rounded-full px-5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <Text
              as="span"
              size="sm"
              weight="semibold"
              className={isDemo ? "text-primary-foreground" : undefined}
            >
              Replay Story
            </Text>
          </Button>
          <AppLink
            href={`/${recap.platform}`}
            variant="ghost"
            size="default"
            className="gap-2 rounded-full px-4"
          >
            <CalendarRange className="size-4" aria-hidden="true" />
            <Text as="span" size="sm" weight="semibold">
              Another Year
            </Text>
          </AppLink>
        </Flex>

        <Text size="xs" tone="muted" className="text-center">
          by{" "}
          <AppLink
            href={AUTHOR_PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="ghost"
            size="sm"
            className="inline px-0 py-0 text-xs font-semibold text-foreground underline underline-offset-4 hover:bg-transparent hover:text-primary"
          >
            @{AUTHOR_PROFILE.githubHandle}
          </AppLink>
        </Text>
      </Stack>
    </MotionBox>
  )
}
