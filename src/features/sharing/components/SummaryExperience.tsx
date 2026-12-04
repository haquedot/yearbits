"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Code2,
  ExternalLink,
  Flame,
  GitCommitHorizontal,
  GitPullRequest,
  Play,
  Table as TableIcon,
  Target,
  TrendingUp,
  Trophy,
  X,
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
import {
  BrandLogo,
  HeroSceneMedia,
  ModalBackgroundMedia,
} from "@/components/ui/media"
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
import { AUTHOR_PROFILE, TRUSTED_AVATAR_HOSTS } from "@/config/app"
import { ShareExportActions } from "@/features/sharing/components/ShareExportActions"
import { buildCanonicalRecapPath } from "@/features/sharing/lib/canonical-url"
import { filterActionableWarnings } from "@/features/story-player/lib/format-recap"
import { getPlatformMetadata, type Metric, type Recap } from "@/features/wrapped"
import {
  formatLocalDateTimeAmPm,
  formatLocalTimeAmPm,
  getBrowserLocalTimezone,
} from "@/lib/timezone"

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
  appBaseUrl?: string
  children?: React.ReactNode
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

function pickMetric(recap: Recap, id: string): Metric | undefined {
  return recap.metrics.find((metric) => metric.id === id)
}

function formatMetric(metric: Metric | undefined): string {
  if (!metric || metric.value === null) {
    return "—"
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

const emptySubscribe = () => () => {}
const subscribeHalfMinute = (callback: () => void) => {
  const timer = window.setInterval(callback, 30_000)
  return () => window.clearInterval(timer)
}

/**
 * Centered tactile result modal matching designs/result_modal.png over blurred hero art
 * with living yearbits-modal-background.svg, verified SRS metrics, semantic Yearbits heatmap,
 * 3-column insight strip, and Download + Share actions.
 */
export function SummaryExperience({
  recap,
  canonicalShareUrl,
  appBaseUrl,
  children,
}: SummaryExperienceProps) {
  const actionableWarnings = filterActionableWarnings(recap.warnings)
  const [showMonthlyDetails, setShowMonthlyDetails] = React.useState(false)
  const [showTable, setShowTable] = React.useState(false)
  const isClient = React.useSyncExternalStore(emptySubscribe, () => true, () => false)
  const timeBucket = React.useSyncExternalStore(
    subscribeHalfMinute,
    () => Math.floor(Date.now() / 30_000),
    () => 0
  )
  const localClock = React.useMemo(() => {
    if (!isClient || timeBucket <= 0) return null
    const timezone = getBrowserLocalTimezone()
    return {
      timezone,
      nowTime: formatLocalTimeAmPm(new Date(timeBucket * 30_000), timezone),
    }
  }, [isClient, timeBucket])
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

  const annual = pickMetric(recap, "annual-contributions")
  const commits = pickMetric(recap, "commit-contributions")
  const prs = pickMetric(recap, "pull-requests-opened")
  const activeDays = pickMetric(recap, "active-days")
  const longestStreak = pickMetric(recap, "longest-streak")
  const consistency = pickMetric(recap, "consistency")
  const prReviews = pickMetric(recap, "pr-reviews")
  const favoriteWeekday = pickMetric(recap, "favorite-weekday")
  const busiestMonth = pickMetric(recap, "busiest-month")

  const kpiTiles = [
    {
      label: "Contributions",
      value: formatMetric(annual),
      icon: Code2,
      chipClass: "bg-accent text-accent-foreground",
    },
    {
      label: "Commits",
      value: formatMetric(commits),
      icon: GitCommitHorizontal,
      chipClass: "bg-status-info-bg text-status-info-foreground",
    },
    {
      label: "Pull Requests",
      value: formatMetric(prs),
      icon: GitPullRequest,
      chipClass: "bg-status-warning-bg text-status-warning-foreground",
    },
    {
      label: "Active Days",
      value: formatMetric(activeDays),
      icon: CalendarCheck2,
      chipClass: "bg-status-success-bg text-status-success-foreground",
    },
    {
      label: "Streak",
      value:
        longestStreak && typeof longestStreak.value === "number"
          ? `${formatMetric(longestStreak)}-day`
          : formatMetric(longestStreak),
      icon: Flame,
      chipClass: "bg-accent text-primary",
    },
  ] as const

  const dailySeries = recap.series.daily
  const monthlySeries = recap.series.monthly

  return (
    <Surface className="relative min-h-svh w-full overflow-hidden py-6 sm:py-10">
      <HeroSceneMedia className="opacity-30 blur-[2px] dark:opacity-20" />

      <Container size="lg" className="relative z-10 px-2.5 sm:px-6">
        <Surface
          as="section"
          aria-labelledby="summary-heading"
          variant="elevated"
          className="relative mx-auto w-full max-w-[970px] overflow-hidden rounded-[24px] sm:rounded-[28px]"
        >
          <ModalBackgroundMedia priority />

          <Surface className="relative z-10 p-3.5 pb-10 sm:p-8 sm:pb-10">
            <Stack gap="md">
              {/* Top centered brand bar + Story & Close controls */}
              <Flex justify="between" align="center" gap="sm">
                <AppLink
                  href={storyHref}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 rounded-full"
                >
                  <Play className="size-3.5" aria-hidden="true" />
                  <Text as="span" size="xs" weight="semibold">
                    Replay Story
                  </Text>
                </AppLink>

                <AppLink
                  href="/"
                  variant="outline"
                  size="sm"
                  className="size-8 rounded-full p-0"
                  aria-label="Close summary and return to home"
                >
                  <X className="size-4" aria-hidden="true" />
                </AppLink>
              </Flex>

              {/* Centered modal title */}
              <Stack gap="xs" align="center" className="text-center">
                

                <Flex gap="xs" align="center">
                  <BrandLogo size={24} priority />
                  <Text
                    as="span"
                    size="lg"
                    weight="bold"
                    className="font-heading"
                  >
                    yearbits.
                  </Text>
                </Flex>
                <Heading id="summary-heading" level={1} size="h1">
                  Your{" "}
                  <Text
                    as="span"
                    size="xl"
                    weight="bold"
                    tone="primary"
                    className="font-heading text-[length:inherit] leading-[inherit] font-[inherit]"
                  >
                    {recap.period.year}
                  </Text>{" "}
                  Yearbits
                </Heading>
                <Text size="sm" tone="muted">
                  A visual year in code for your {platform?.name ?? recap.platform}{" "}
                  activity.
                </Text>
              </Stack>

              {/* Profile strip sitting above lake/horizon */}
              <Flex
                direction="row"
                justify="between"
                align="center"
                wrap="wrap"
                gap="sm"
                className="px-0.5 sm:px-1"
              >
                <Flex gap="sm" align="center" className="min-w-0 sm:gap-4">
                  <Surface
                    variant="elevated"
                    padding="xs"
                    className="shrink-0 rounded-2xl"
                  >
                    <Avatar className="size-14 rounded-xl sm:size-20">
                      {avatarSrc && (
                        <AvatarImage
                          src={avatarSrc}
                          alt={`${recap.profile.displayName} avatar`}
                        />
                      )}
                      <AvatarFallback className="rounded-xl bg-primary text-lg font-bold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Surface>

                  <Stack gap="none">
                    <Flex gap="xs" align="center" wrap="wrap">
                      <PlatformIcon
                        name={platform?.iconName ?? "github"}
                        className="size-4 text-foreground"
                      />
                      <Heading level={2} size="h3" className="break-words">
                        {recap.profile.displayName}
                      </Heading>
                      <AppLink
                        href={recap.profile.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="ghost"
                        size="sm"
                        className="size-7 rounded-full p-0"
                        aria-label={`Open ${recap.profile.username} public profile`}
                      >
                        <ExternalLink className="size-3.5 text-primary" />
                      </AppLink>
                    </Flex>
                    <Text size="xs" tone="muted" className="font-mono">
                      @{recap.profile.username} ·{" "}
                      {localClock
                        ? `Updated ${formatLocalDateTimeAmPm(recap.period.asOf, localClock.timezone)} (${localClock.timezone}) · Now ${localClock.nowTime}`
                        : `UTC ${recap.period.start.slice(0, 10)} – ${recap.period.asOf.slice(0, 10)}`}
                    </Text>
                  </Stack>
                </Flex>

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

              {actionableWarnings.length > 0 && (
                <Alert className="bg-card/95">
                  <AlertTriangle className="size-4" aria-hidden="true" />
                  <AlertTitle>Data &amp; coverage notice</AlertTitle>
                  <AlertDescription>{actionableWarnings.join(" ")}</AlertDescription>
                </Alert>
              )}

              {/* 5 Compact KPI Tiles matching result_modal.png */}
              <Stack gap="xs">
                <Heading level={2} size="h4" className="sr-only">
                  Annual Overview
                </Heading>
                <Surface
                  className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-5"
                  aria-label="Key annual metrics"
                >
                  {kpiTiles.map((tile, index) => {
                    const TileIcon = tile.icon
                    return (
                      <Surface
                        key={tile.label}
                        variant="card"
                        padding="sm"
                        className={`rounded-2xl bg-card/95 p-2.5 shadow-tactile-sm sm:p-3 ${
                          index === kpiTiles.length - 1
                            ? "col-span-2 sm:col-span-1"
                            : ""
                        }`}
                      >
                        <Flex gap="sm" align="center">
                          <Surface
                            padding="xs"
                            className={`shrink-0 rounded-xl ${tile.chipClass}`}
                          >
                            <TileIcon className="size-4" aria-hidden="true" />
                          </Surface>
                          <Stack gap="none" className="min-w-0">
                            <Heading
                              level={3}
                              size="h4"
                              tabular
                              className="truncate leading-tight"
                            >
                              {tile.value}
                            </Heading>
                            <Text size="xs" tone="muted" className="truncate">
                              {tile.label}
                            </Text>
                          </Stack>
                        </Flex>
                      </Surface>
                    )
                  })}
                </Surface>
              </Stack>

              {/* Heatmap panel */}
              {dailySeries && dailySeries.points.length > 0 && (
                <Surface
                  variant="card"
                  padding="sm"
                  className="rounded-2xl bg-card/95 p-2.5 shadow-tactile-sm sm:p-4"
                >
                  <Heatmap
                    points={dailySeries.points}
                    label={`${dailySeries.label} heatmap for ${recap.profile.username}`}
                    summaryText={`Public UTC activity through ${recap.period.asOf.slice(0, 10)}.`}
                  />
                </Surface>
              )}

              {/* 3-Column Highlight Strip (only verified SRS insights) */}
              <Surface
                variant="card"
                padding="md"
                className="rounded-2xl bg-card/95 shadow-tactile-sm"
              >
                <Grid columns={3} gap="md">
                  <Flex gap="sm" align="center">
                    <Surface
                      variant="secondary"
                      padding="xs"
                      className="shrink-0 rounded-xl"
                    >
                      <Trophy
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                    </Surface>
                    <Stack gap="none">
                      <Text size="sm" weight="bold" tabular>
                        {consistency && consistency.value !== null
                          ? `${formatMetric(consistency)}% Active`
                          : `${formatMetric(prReviews)} Reviews`}
                      </Text>
                      <Text size="xs" tone="muted">
                        {consistency && consistency.value !== null
                          ? "Year consistency"
                          : "Pull request reviews"}
                      </Text>
                    </Stack>
                  </Flex>

                  <Flex gap="sm" align="center">
                    <Surface
                      variant="secondary"
                      padding="xs"
                      className="shrink-0 rounded-xl"
                    >
                      <TrendingUp
                        className="size-4 text-status-success"
                        aria-hidden="true"
                      />
                    </Surface>
                    <Stack gap="none">
                      <Text size="sm" weight="bold">
                        {favoriteWeekday && favoriteWeekday.value !== null
                          ? `${formatMetric(favoriteWeekday)}s`
                          : "Quiet"}
                      </Text>
                      <Text size="xs" tone="muted">
                        Most active weekday
                      </Text>
                    </Stack>
                  </Flex>

                  <Flex gap="sm" align="center">
                    <Surface
                      variant="secondary"
                      padding="xs"
                      className="shrink-0 rounded-xl"
                    >
                      <Target
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                    </Surface>
                    <Stack gap="none">
                      <Text size="sm" weight="bold">
                        {busiestMonth && busiestMonth.value !== null
                          ? `${formatMetric(busiestMonth)} ${recap.period.year}`
                          : `${recap.period.year} UTC`}
                      </Text>
                      <Text size="xs" tone="muted">
                        Most active month
                      </Text>
                    </Stack>
                  </Flex>
                </Grid>
              </Surface>

              {/* Tactile Download + Video + Share Actions */}
              <Surface className="pt-1">
                <ShareExportActions
                  platform={recap.platform}
                  username={recap.profile.username}
                  displayName={recap.profile.displayName}
                  year={recap.period.year}
                  isYearToDate={recap.period.isYearToDate}
                  canonicalShareUrl={canonicalShareUrl}
                  appBaseUrl={appBaseUrl}
                  recap={recap}
                  compact
                />
              </Surface>

              <Separator />

              {/* Accessible Monthly Chart/Table toggle + Methodology Link */}
              <Stack gap="sm">
                <Flex justify="between" align="center" gap="sm" wrap="wrap">
                  {monthlySeries && monthlySeries.points.length > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowMonthlyDetails((prev) => !prev)}
                      aria-expanded={showMonthlyDetails}
                      className="gap-1.5 rounded-full"
                    >
                      {showMonthlyDetails ? (
                        <ChevronUp className="size-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="size-3.5" aria-hidden="true" />
                      )}
                      <Text as="span" size="xs" weight="semibold">
                        Monthly Chart &amp; Data Table
                      </Text>
                    </Button>
                  ) : (
                    <Text size="xs" tone="muted">
                      Generated {recap.generatedAt.slice(0, 10)} (UTC)
                    </Text>
                  )}

                  <Flex gap="xs" align="center" wrap="wrap">
                    <Text size="xs" tone="muted" className="mr-1">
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
                    <AppLink
                      href={`/${recap.platform}`}
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                    >
                      Another Year
                    </AppLink>
                    <AppLink
                      href="/about"
                      variant="outline"
                      size="sm"
                      className="gap-1.5 rounded-full"
                    >
                      <BookOpen className="size-3.5" aria-hidden="true" />
                      Read Methodology
                    </AppLink>
                  </Flex>
                </Flex>

                {showMonthlyDetails && monthlySeries && (
                  <Surface
                    variant="card"
                    padding="md"
                    className="rounded-2xl bg-card/95 shadow-tactile-sm"
                  >
                    <Stack gap="sm">
                      <Flex justify="between" align="center" gap="sm" wrap="wrap">
                        <Text size="xs" weight="semibold" tone="muted">
                          {monthlySeries.label}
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
                            <BarChart3
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <TableIcon
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <Text as="span" size="xs" weight="medium">
                            {showTable ? "Show chart" : "Show data table"}
                          </Text>
                        </Button>
                      </Flex>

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
                                    : new Intl.NumberFormat("en-US").format(
                                        point.y
                                      )}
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
                    </Stack>
                  </Surface>
                )}
              </Stack>
              {children}
            </Stack>
          </Surface>
        </Surface>
      </Container>
    </Surface>
  )
}
