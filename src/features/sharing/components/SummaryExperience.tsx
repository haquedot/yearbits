"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarRange,
  ExternalLink,
  Play,
  Table as TableIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
import { BrandLogo, ModalBackgroundMedia } from "@/components/ui/media"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Separator } from "@/components/ui/separator"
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
import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import { ShareExportActions } from "@/features/sharing/components/ShareExportActions"
import { buildCanonicalRecapPath } from "@/features/sharing/lib/canonical-url"
import { getPlatformMetadata, type Metric, type Recap } from "@/features/wrapped"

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

export interface SummaryExperienceProps {
  recap: Recap
  canonicalShareUrl: string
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

function formatMetric(metric: Metric): string {
  if (metric.value === null) {
    return "Unavailable"
  }
  if (typeof metric.value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: Number.isInteger(metric.value) ? 0 : 1,
    }).format(metric.value)
  }
  return metric.value
}

function resolveCoverageLabel(recap: Recap): string {
  if (recap.coverage === "unavailable") {
    return "Calendar Unavailable"
  }
  if (recap.coverage === "partial") {
    return recap.period.isYearToDate
      ? "Year to Date · Partial Coverage"
      : "Partial Coverage"
  }
  return recap.period.isYearToDate ? "Year to Date (UTC)" : "Complete Year (UTC)"
}

export function SummaryExperience({
  recap,
  canonicalShareUrl,
}: SummaryExperienceProps) {
  const [showTable, setShowTable] = React.useState(false)
  const platform = getPlatformMetadata(recap.platform)
  const storyHref = buildCanonicalRecapPath(
    recap.platform,
    recap.profile.username.toLowerCase(),
    recap.period.year
  )
  const avatarSrc = isTrustedAvatarUrl(recap.profile.avatarUrl)
    ? recap.profile.avatarUrl
    : undefined
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const dailySeries = recap.series.daily
  const monthlySeries = recap.series.monthly

  const displayMetrics = recap.metrics.filter((m) =>
    [
      "annual-contributions",
      "active-days",
      "longest-streak",
      "consistency",
      "eligible-days",
      "commit-contributions",
      "pull-requests-opened",
      "issues-opened",
      "pr-reviews",
    ].includes(m.id)
  )

  return (
    <Container size="lg" className="py-6 sm:py-10">
      <Surface
        as="section"
        aria-labelledby="summary-heading"
        variant="elevated"
        className="mx-auto w-full max-w-4xl overflow-hidden rounded-3xl"
      >
        {/* Top ambient modal header band matching designs/result_modal.png */}
        <Surface className="relative h-28 w-full overflow-hidden border-b border-border/60 sm:h-32">
          <ModalBackgroundMedia priority />
          <Surface className="relative z-10 flex h-full flex-col justify-between px-5 py-4 sm:px-8">
            <Flex justify="between" align="center" gap="sm" wrap="wrap">
              <Surface
                variant="pill"
                padding="xs"
                className="flex items-center gap-2 px-3 py-1"
              >
                <BrandLogo size={18} />
                <Text as="span" size="xs" weight="bold">
                  yearbits.
                </Text>
              </Surface>

              <Flex gap="xs" wrap="wrap">
                {platform && (
                  <Badge variant="outline" className="gap-1">
                    <PlatformIcon name={platform.iconName} className="size-3" />
                    {platform.name}
                  </Badge>
                )}
                <Badge
                  variant={
                    recap.coverage === "complete"
                      ? "secondary"
                      : recap.coverage === "partial"
                        ? "outline"
                        : "destructive"
                  }
                >
                  {resolveCoverageLabel(recap)}
                </Badge>
              </Flex>
            </Flex>

            <Text size="xs" tone="muted" className="font-mono">
              UTC {recap.period.start.slice(0, 10)} to{" "}
              {recap.period.asOf.slice(0, 10)} · Generated{" "}
              {recap.generatedAt.slice(0, 10)}
            </Text>
          </Surface>
        </Surface>

        <Stack gap="lg" className="p-5 sm:p-8">
          {/* Profile Header */}
          <Flex
            direction="responsive-row"
            justify="between"
            align="center"
            gap="md"
          >
            <Flex gap="md" align="center">
              <Avatar size="lg">
                {avatarSrc && (
                  <AvatarImage
                    src={avatarSrc}
                    alt={`${recap.profile.displayName} avatar`}
                  />
                )}
                <AvatarFallback className="bg-primary font-bold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <Stack gap="none">
                <Flex gap="xs" align="center" wrap="wrap">
                  <Heading
                    id="summary-heading"
                    level={1}
                    size="h1"
                    className="break-words"
                  >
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
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </AppLink>
                </Flex>
                <Text size="sm" tone="muted" className="font-mono">
                  @{recap.profile.username} · {recap.period.year} Annual Summary
                </Text>
              </Stack>
            </Flex>

            <Flex gap="xs" wrap="wrap">
              <AppLink
                href={storyHref}
                variant="secondary"
                size="sm"
                className="gap-1.5 rounded-full"
              >
                <Play className="size-3.5" aria-hidden="true" />
                <Text as="span" size="xs" weight="semibold">
                  Replay Story
                </Text>
              </AppLink>
              <AppLink
                href={`/${recap.platform}`}
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-full"
              >
                <CalendarRange className="size-3.5" aria-hidden="true" />
                <Text as="span" size="xs" weight="semibold">
                  Another Year
                </Text>
              </AppLink>
            </Flex>
          </Flex>

          {recap.warnings.length > 0 && (
            <Alert>
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertTitle>Data &amp; coverage notice</AlertTitle>
              <AlertDescription>{recap.warnings.join(" ")}</AlertDescription>
            </Alert>
          )}

          {/* Share & PNG Export Actions */}
          <ShareExportActions
            platform={recap.platform}
            username={recap.profile.username}
            displayName={recap.profile.displayName}
            year={recap.period.year}
            isYearToDate={recap.period.isYearToDate}
            canonicalShareUrl={canonicalShareUrl}
          />

          <Separator />

          {/* Verified KPI Grid (1 col mobile -> 2 col sm -> 3 col lg) */}
          <Stack gap="sm">
            <Heading level={2} size="h2">
              Annual Overview
            </Heading>
            <Grid columns={3} gap="sm">
              {displayMetrics.map((metric) => (
                <Surface key={metric.id} variant="card" padding="md">
                  <Stack gap="xs">
                    <Flex justify="between" align="center" gap="xs">
                      <Text size="xs" weight="semibold" tone="muted">
                        {metric.label}
                      </Text>
                      {metric.coverage !== "complete" && (
                        <Badge variant="outline">{metric.coverage}</Badge>
                      )}
                    </Flex>
                    <Heading level={3} size="h2" tabular className="text-primary">
                      {formatMetric(metric)}
                      {metric.value !== null && metric.unit ? (
                        <Text
                          as="span"
                          size="xs"
                          tone="muted"
                          className="ml-1.5"
                        >
                          {metric.unit}
                        </Text>
                      ) : null}
                    </Heading>
                    <Text size="xs" tone="muted">
                      {metric.definition}
                    </Text>
                  </Stack>
                </Surface>
              ))}
            </Grid>
          </Stack>

          {/* Daily Heatmap */}
          {dailySeries && dailySeries.points.length > 0 && (
            <Stack gap="sm">
              <Heading level={2} size="h2">
                Daily Contribution Grid
              </Heading>
              <Surface variant="card" padding="md">
                <Heatmap
                  points={dailySeries.points}
                  label={`${dailySeries.label} heatmap for ${recap.profile.username}`}
                  summaryText={`Observed daily UTC contributions through ${recap.period.asOf.slice(0, 10)}.`}
                />
              </Surface>
            </Stack>
          )}

          {/* Monthly Activity Distribution + Data Table Alternative */}
          {monthlySeries && monthlySeries.points.length > 0 && (
            <Stack gap="sm">
              <Flex justify="between" align="center" gap="sm" wrap="wrap">
                <Heading level={2} size="h2">
                  Monthly Distribution
                </Heading>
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

              <Surface variant="card" padding="md">
                {showTable ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month (UTC)</TableHead>
                        <TableHead>Contributions</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {monthlySeries.points.map((point) => (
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
                    points={monthlySeries.points}
                    label={`${monthlySeries.label} for ${recap.profile.username}`}
                  />
                )}
              </Surface>
            </Stack>
          )}

          <Separator />

          {/* Methodology & Scope Footer */}
          <Flex justify="between" align="center" gap="sm" wrap="wrap">
            <Flex gap="xs" align="center">
              <BookOpen className="size-4 text-primary" aria-hidden="true" />
              <Text size="xs" tone="muted">
                Metrics reflect public GitHub calendar &amp; collection events in UTC. Unknown dates break streaks and suppress consistency percentages.
              </Text>
            </Flex>
            <AppLink
              href="/about"
              variant="outline"
              size="sm"
              className="rounded-full"
            >
              Read Methodology
            </AppLink>
          </Flex>
        </Stack>
      </Surface>
    </Container>
  )
}

