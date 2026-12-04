"use client"

import { type CSSProperties, useId, useMemo, useState, useSyncExternalStore } from "react"
import dynamic from "next/dynamic"

import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { computeCommitDensityPercent } from "@/components/ui/heatmap"
import { ModalDeveloperMedia } from "@/components/ui/media"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import type {
  MetricCoverageMeta,
  Recap,
  RecapInsights,
  SeriesPoint,
} from "@/features/wrapped"
import {
  COMMON_IANA_TIMEZONES,
  formatHour12,
  formatHourShort12,
  formatLocalTimeAmPm,
  getBrowserLocalTimezone,
  rebucketTimestampsByTimezone,
  type RebucketedCommitTimeResult,
} from "@/lib/timezone"

import { classifyDeveloperPersonality } from "../analytics/personality.analytics"

const ActivityBarChart = dynamic(
  () =>
    import("@/components/ui/activity-chart").then(
      (mod) => mod.ActivityBarChart
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-56 w-full rounded-xl sm:h-64" />,
  }
)
const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
})
const zoneItems = [
  { value: "local", label: "Browser local" },
  ...COMMON_IANA_TIMEZONES.map((zone) => ({ value: zone, label: zone })),
]

function format(value: number | null | undefined) {
  return value == null ? "Unavailable" : numberFormat.format(value)
}

function CoverageNote({ coverage }: { coverage: MetricCoverageMeta }) {
  return (
    <Stack gap="xs">
      <Flex gap="xs" wrap="wrap">
        <Badge variant="outline" className="capitalize">
          {coverage.status} coverage
        </Badge>
        {coverage.truncated && (
          <Badge variant="outline">Sample limit reached</Badge>
        )}
      </Flex>
      <Text size="sm" tone="muted">
        {coverage.explanation}
      </Text>
    </Stack>
  )
}

function MeasuredChart({
  points,
  label,
  valueLabel,
}: {
  points: SeriesPoint[]
  label: string
  valueLabel: string
}) {
  const [showTable, setShowTable] = useState(false)

  return (
    <Stack gap="xs" className="min-w-0">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="self-start"
        aria-label={`${showTable ? "Show chart" : "Show data table"} for ${label}`}
        onClick={() => setShowTable((visible) => !visible)}
      >
        {showTable ? "Show chart" : "Show data table"}
      </Button>
      {showTable ? (
        <Table aria-label={label} className="[&_th]:whitespace-normal">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Measure</TableHead>
              <TableHead scope="col">{valueLabel}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {points.map(({ x, y, label: fullLabel }) => (
              <TableRow key={x}>
                <TableHead scope="row">{fullLabel ?? x}</TableHead>
                <TableCell>{format(y)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <ActivityBarChart
          points={points}
          label={label}
          valueLabel={valueLabel}
        />
      )}
    </Stack>
  )
}

function Collaboration({ pullRequests, issues, collaboration }: RecapInsights) {
  const rows = [
    {
      x: "PRs opened",
      y: pullRequests?.openedInYear,
      label: "Pull requests opened in the year",
    },
    {
      x: "PRs merged",
      y: pullRequests?.mergedInYear,
      label: "Pull requests merged in the year, regardless of open date",
    },
    {
      x: "Cohort merged",
      y: pullRequests?.openedInYearMergedByCutoff,
      label: "Year-opened pull requests merged by cutoff",
    },
    { x: "Issues opened", y: issues?.openedInYear },
    {
      x: "Issues closed",
      y: issues?.authoredClosedInYear,
      label: "Authored issues closed in the year",
    },
    {
      x: "Reviews",
      y: collaboration?.pullRequestReviews ?? pullRequests?.reviewsSubmitted,
    },
  ].map(({ x, y, label }) => ({ x, y: y ?? null, label }))

  return (
    <Surface variant="card" padding="md">
      <Stack gap="sm">
        <Heading level={3} size="h4">
          Collaboration Insights
        </Heading>
        {rows.some(({ y }) => y !== null) && (
          <MeasuredChart
            points={rows}
            label="Collaboration activity counts"
            valueLabel="Count"
          />
        )}
        <Surface className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {rows.map(({ x, y, label }) => (
            <Text key={x} size="sm" className="min-w-0" tabular>
              {label ?? x}
              <Text as="strong" weight="bold" className="block">
                {format(y)}
              </Text>
            </Text>
          ))}
        </Surface>
        {pullRequests && (
          <>
            <Text size="sm" tone="muted">
              {pullRequests.cohortMergeRatePercent === null
                ? "Cohort merge rate unavailable."
                : `${format(pullRequests.cohortMergeRatePercent)}% of pull requests opened this year were merged by the reporting cutoff.`}
            </Text>
            <Text size="sm" tone="muted">
              Still open at cutoff {format(pullRequests.stillOpenAtCutoff)} ·
              Closed without merge{" "}
              {format(pullRequests.closedWithoutMergeAtCutoff)}
            </Text>
            <CoverageNote coverage={pullRequests.coverage} />
          </>
        )}
        {issues && <CoverageNote coverage={issues.coverage} />}
        {collaboration && <CoverageNote coverage={collaboration.coverage} />}
      </Stack>
    </Surface>
  )
}

function Projects({
  repositories,
}: {
  repositories: NonNullable<RecapInsights["repositories"]>
}) {
  const spotlight = repositories.mostContributedRepository
  const ranked = repositories.topRepositories.slice(0, 5)

  return (
    <Stack gap="sm">
      {spotlight && (
        <Surface variant="card" padding="none">
          <Surface className="relative grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Stack gap="xs" className="min-w-0 p-6 pb-24">
              <Heading level={3} size="h4">
                Favourite Project
              </Heading>
              <AppLink
                href={spotlight.url}
                variant="inline"
                external
                className="h-auto justify-start px-0 break-all whitespace-normal"
              >
                {spotlight.nameWithOwner}
              </AppLink>
              {spotlight.description && (
                <Text size="sm" className="wrap-anywhere">
                  {spotlight.description}
                </Text>
              )}
              <Text size="sm" tone="muted" tabular>
                {format(spotlight.totalMeasuredContributions)} measured
                contributions
                {spotlight.primaryLanguage
                  ? ` · ${spotlight.primaryLanguage}`
                  : ""}
                {spotlight.isOwnedByUser ? " · Owned" : " · External"}
              </Text>
            </Stack>
            <ModalDeveloperMedia
              interactive={false}
              className="absolute bottom-0 right-0 mx-auto max-w-40"
            />
          </Surface>
        </Surface>
      )}
      <Surface variant="card" padding="md">
        <Stack gap="sm">
          <Heading level={3} size="h4">
            Top 5 Repositories
          </Heading>
          <Text size="sm" tone="muted">
            {repositories.rankingDefinition}
          </Text>
          {ranked.length > 0 ? (
            <Table
              aria-label="Ranked repositories"
              className="table-fixed whitespace-normal"
            >
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-9 px-1">
                    Rank
                  </TableHead>
                  <TableHead scope="col" className="px-1">
                    Repository
                  </TableHead>
                  <TableHead scope="col" className="w-20 px-1 text-right">
                    Measured
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranked.map((repo, index) => (
                  <TableRow key={repo.nameWithOwner}>
                    <TableCell className="px-1">{index + 1}</TableCell>
                    <TableCell className="px-1 whitespace-normal">
                      <AppLink
                        href={repo.url}
                        variant="inline"
                        external
                        className="h-auto justify-start px-0 break-all whitespace-normal"
                      >
                        {repo.nameWithOwner}
                      </AppLink>
                    </TableCell>
                    <TableCell className="px-1 text-right">
                      {format(repo.totalMeasuredContributions)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Text size="sm">No repository activity could be ranked.</Text>
          )}
          <CoverageNote coverage={repositories.coverage} />
        </Stack>
      </Surface>
    </Stack>
  )
}

function RhythmHeatmap({ rhythm }: { rhythm: RebucketedCommitTimeResult }) {
  const max = Math.max(1, ...rhythm.dayHourMatrix.flat())

  return (
    <Stack gap="xs">
      <Heading level={4} size="h5">
        Day and hour rhythm
      </Heading>
      <Flex gap="xs" wrap="wrap" align="center" aria-label="Heatmap intensity">
        <Text size="xs" tone="muted">
          0 commits
        </Text>
        <Surface className="size-3 rounded-sm bg-heatmap-0" aria-hidden="true" />
        {[22, 46, 72, 100].map((pct) => (
          <Surface
            key={pct}
            style={{ "--heatmap-density": `${pct}%` } as CSSProperties}
            className="heatmap-cell-dense size-3 rounded-sm"
            aria-hidden="true"
          />
        ))}
        <Text size="xs" tone="muted">
          More commits
        </Text>
      </Flex>
      <Surface
        role="region"
        aria-label="Day and hour rhythm scroll area"
        tabIndex={0}
        className="max-w-full overflow-x-auto rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Table
          aria-label={`Accessible commits by day and hour in ${rhythm.timezone}`}
          className="w-max"
        >
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="px-1">
                Day
              </TableHead>
              {rhythm.hourDistribution.map(({ hour, label }) => (
                <TableHead
                  key={hour}
                  scope="col"
                  className="px-1 text-center"
                  aria-label={label}
                >
                  {formatHourShort12(hour)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rhythm.weekdayDistribution.map(({ weekday, weekdayIndex }) => (
              <TableRow key={weekday}>
                <TableHead scope="row" className="px-1" aria-label={weekday}>
                  {weekday.slice(0, 3)}
                </TableHead>
                {rhythm.dayHourMatrix[weekdayIndex].map((count, hour) => (
                  <TableCell
                    key={hour}
                    className="p-0.5"
                    title={`${weekday} ${formatHour12(hour)} · ${count} commits`}
                  >
                    <Surface
                      aria-hidden="true"
                      style={
                        count > 0
                          ? ({
                              "--heatmap-density": `${computeCommitDensityPercent(count, max)}%`,
                            } as CSSProperties)
                          : undefined
                      }
                      className={`h-5 min-w-6 rounded-sm ${
                        count > 0 ? "heatmap-cell-dense" : "bg-heatmap-0"
                      }`}
                    />
                    <Text as="span" className="sr-only">
                      {count}
                    </Text>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Surface>
    </Stack>
  )
}

const emptySubscribe = () => () => {}
const subscribeHalfMinute = (callback: () => void) => {
  const timer = window.setInterval(callback, 30_000)
  return () => window.clearInterval(timer)
}

function CodingHabits({
  insights,
  calendarCoverage,
}: {
  insights: RecapInsights
  calendarCoverage: Recap["coverage"]
}) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const timeBucket = useSyncExternalStore(
    subscribeHalfMinute,
    () => Math.floor(Date.now() / 30_000),
    () => 0
  )
  const [selectedZone, setSelectedZone] = useState<string | null>(null)
  const selection = selectedZone ?? (isClient ? "local" : "UTC")
  const zone =
    selection === "local"
      ? isClient
        ? getBrowserLocalTimezone()
        : "UTC"
      : selection
  const systemTime =
    isClient && timeBucket > 0
      ? formatLocalTimeAmPm(new Date(timeBucket * 30_000), getBrowserLocalTimezone())
      : null
  const zoneLabel = useId()
  const { commitTime, overview, pullRequests, collaboration, repositories } =
    insights
  const rhythm = useMemo(
    () =>
      commitTime &&
      rebucketTimestampsByTimezone(commitTime.authoredTimestamps, zone),
    [commitTime, zone]
  )
  const hasRhythm =
    rhythm &&
    rhythm.sampleCount > 0 &&
    commitTime?.coverage.status !== "unavailable"
  const personality =
    commitTime &&
    rhythm &&
    overview &&
    pullRequests &&
    collaboration &&
    repositories
      ? classifyDeveloperPersonality({
          commitTime: {
            ...commitTime,
            ...rhythm,
            accessibleCommitCount: rhythm.sampleCount,
          },
          pullRequests,
          collaboration,
          repositories,
          streaks: {
            activeDays: overview.activeDays ?? 0,
            consistencyPercent: overview.consistencyPercent,
            longestStreak: {
              length: overview.longestStreak ?? 0,
              startDate: null,
              endDate: null,
            },
            endingStreak: overview.currentStreak ?? 0,
          },
          isPreAccountYear: overview.coverage.status === "unavailable",
          calendarCoverage,
        })
      : insights.personality

  return (
    <Stack gap="sm">
      <Surface variant="card" padding="md">
        <Stack gap="sm">
          <Heading level={3} size="h4">
            Coding Habits
          </Heading>
          {commitTime && <CoverageNote coverage={commitTime.coverage} />}
          {hasRhythm ? (
            <>
              <Stack gap="xs">
                <Text id={zoneLabel} size="sm" weight="semibold">
                  Commit time zone
                </Text>
                <Select
                  items={zoneItems}
                  value={selection}
                  onValueChange={(next) => {
                    if (next === null) return
                    setSelectedZone(next)
                  }}
                >
                  <SelectTrigger
                    aria-labelledby={zoneLabel}
                    className="max-w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {zoneItems.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Text size="sm" tone="muted" aria-live="polite">
                  {format(rhythm.sampleCount)} accessible authored commits in{" "}
                  {rhythm.timezone}
                  {rhythm.mostActiveHour
                    ? ` · Peak hour ${formatHour12(rhythm.mostActiveHour.hour)}`
                    : ""}
                  {systemTime ? ` · System time ${systemTime}` : ""}. The annual
                  calendar uses UTC.
                </Text>
              </Stack>
              <Surface className="grid gap-3 md:grid-cols-2">
                <Stack gap="xs" className="min-w-0">
                  <Heading level={4} size="h5">
                    Commits by weekday
                  </Heading>
                  <MeasuredChart
                    points={rhythm.weekdayDistribution.map(
                      ({ weekday, count }) => ({
                        x: weekday.slice(0, 3),
                        y: count,
                        label: weekday,
                      })
                    )}
                    label="Commits by weekday"
                    valueLabel="Commits"
                  />
                </Stack>
                <Stack gap="xs" className="min-w-0">
                  <Heading level={4} size="h5">
                    Commits by hour
                  </Heading>
                  <MeasuredChart
                    points={rhythm.hourDistribution.map(
                      ({ hour, label, count }) => ({
                        x: formatHourShort12(hour),
                        y: count,
                        label,
                      })
                    )}
                    label="Commits by hour"
                    valueLabel="Commits"
                  />
                </Stack>
              </Surface>
              <RhythmHeatmap rhythm={rhythm} />
            </>
          ) : (
            <Text size="sm">
              No accessible authored commit timestamps are available for these
              charts.
            </Text>
          )}
        </Stack>
      </Surface>
      {personality && (
        <Surface variant="card" padding="md">
          <Stack gap="xs" aria-live="polite">
            <Heading level={3} size="h4">
              Developer Personality
            </Heading>
            <Badge variant="outline" className="w-fit capitalize">
              {personality.coverage} coverage
            </Badge>
            <Text weight="bold">{personality.label}</Text>
            <Text size="sm">{personality.factualSummary}</Text>
            <Text size="sm" tone="muted">
              {personality.rule}
            </Text>
          </Stack>
        </Surface>
      )}
    </Stack>
  )
}

export function AdvancedResults({
  insights,
  calendarCoverage,
}: {
  insights: RecapInsights
  calendarCoverage: Recap["coverage"]
}) {
  const { overview, repositories } = insights
  return (
    <Stack gap="sm">
      <Heading level={2} size="h3">
        GitHub Insights
      </Heading>
      {overview && (
        <Surface variant="card" padding="md">
          <Stack gap="sm">
            <Heading level={3} size="h4">
              Activity Details
            </Heading>
            <Surface className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Text size="sm" tabular>
                Inactive days
                <Text as="strong" weight="bold" className="block">
                  {format(overview.inactiveDays)}
                </Text>
              </Text>
              <Text size="sm" tabular>
                {overview.coverage.status === "partial"
                  ? "Observed peak date (UTC)"
                  : "Peak date (UTC)"}
                <Text as="strong" weight="bold" className="block">
                  {overview.mostActiveDate?.date ?? "Unavailable"}
                </Text>
              </Text>
              {overview.mostActiveDate && (
                <Text size="sm" tabular>
                  Peak date contributions
                  <Text as="strong" weight="bold" className="block">
                    {format(overview.mostActiveDate.count)}
                  </Text>
                </Text>
              )}
              {overview.privateScopeIncluded && (
                <>
                  <Text size="sm" tabular>
                    Public contributions
                    <Text as="strong" weight="bold" className="block">
                      {format(overview.publicContributions)}
                    </Text>
                  </Text>
                  <Text size="sm" tabular>
                    Private contributions
                    <Text as="strong" weight="bold" className="block">
                      {format(overview.privateContributions)}
                    </Text>
                  </Text>
                </>
              )}
            </Surface>
            <CoverageNote coverage={overview.coverage} />
          </Stack>
        </Surface>
      )}
      {(insights.pullRequests || insights.issues || insights.collaboration) && (
        <Collaboration {...insights} />
      )}
      {repositories && <Projects repositories={repositories} />}
      {(insights.commitTime || insights.personality) && (
        <CodingHabits insights={insights} calendarCoverage={calendarCoverage} />
      )}
    </Stack>
  )
}
