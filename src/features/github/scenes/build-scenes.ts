import { ALGORITHM_VERSION, DEFAULT_TIMEZONE, SCHEMA_VERSION } from "@/config/app"
import {
  analyzeCollaboration,
  analyzeIssues,
  analyzePullRequests,
  buildCollaborationMetrics,
} from "@/features/github/analytics/collaboration.analytics"
import { analyzeCommitTimes } from "@/features/github/analytics/commit-time.analytics"
import {
  buildContributionOverviewInsight,
  buildExtendedOverviewMetrics,
} from "@/features/github/analytics/contribution.analytics"
import { buildCoreContributionMetrics } from "@/features/github/analytics/contributions"
import {
  analyzeMonthlyActivity,
  buildMonthlyMetrics,
} from "@/features/github/analytics/monthly-activity"
import { classifyDeveloperPersonality } from "@/features/github/analytics/personality.analytics"
import {
  analyzeRepositories,
  buildRepositoryMetrics,
} from "@/features/github/analytics/repository.analytics"
import {
  analyzeStreaks,
  buildStreakMetrics,
} from "@/features/github/analytics/streaks"
import type {
  NormalizedContributionDay,
  NormalizedGitHubData,
} from "@/features/github/domain/github.types"
import {
  recapSchema,
  type DataSeries,
  type Recap,
  type RecapRequest,
  type Scene,
  type SeriesPoint,
} from "@/features/wrapped"

function computeHeatmapLevel(
  day: NormalizedContributionDay,
  maxDailyCount: number
): 0 | 1 | 2 | 3 | 4 | "unknown" | "future" {
  if (day.status === "unknown") {
    return "unknown"
  }
  if (day.status === "future") {
    return "future"
  }
  const count = day.count ?? 0
  if (count <= 0) {
    return 0
  }
  if (maxDailyCount <= 4) {
    return Math.min(4, count) as 1 | 2 | 3 | 4
  }
  const ratio = Math.log1p(count) / Math.log1p(maxDailyCount)
  if (ratio <= 0.28) {
    return 1
  }
  if (ratio <= 0.52) {
    return 2
  }
  if (ratio <= 0.76) {
    return 3
  }
  return 4
}

function buildDailySeries(days: readonly NormalizedContributionDay[]): DataSeries {
  const maxDailyCount = days.reduce((max, day) => {
    if (day.status === "observed" && day.count !== null && day.count > max) {
      return day.count
    }
    return max
  }, 0)

  const points: SeriesPoint[] = days.map((day) => {
    const level = computeHeatmapLevel(day, maxDailyCount)
    const label =
      day.status === "unknown"
        ? `${day.date}: coverage unknown`
        : day.status === "future"
          ? `${day.date}: upcoming date`
          : `${day.date}: ${day.count ?? 0} contributions`
    return {
      x: day.date,
      y: day.status === "observed" ? day.count : null,
      level,
      label,
    }
  })

  return {
    label: "Daily public contributions (UTC)",
    points,
  }
}

/**
 * Assembles a provider-neutral, Zod-validated Recap and ordered Scene list
 * from normalized GitHub data.
 */
export function buildGitHubRecap(
  data: NormalizedGitHubData,
  request: RecapRequest
): Recap {
  const coreMetrics = buildCoreContributionMetrics(data)
  const streakAnalytics = analyzeStreaks(
    data.days,
    data.eligibleElapsedDays,
    data.coverage,
    data.eligibleEndExclusiveDate
  )
  const streakMetrics = buildStreakMetrics(
    streakAnalytics,
    data.coverage,
    data.eligibleElapsedDays,
    data.isPreAccountYear
  )
  const monthlyAnalytics = analyzeMonthlyActivity(
    data.days,
    request.period.year
  )
  const monthlyMetrics = buildMonthlyMetrics(
    monthlyAnalytics,
    data.coverage,
    data.isPreAccountYear
  )

  const overviewInsight = buildContributionOverviewInsight({
    data,
    period: request.period,
    streaks: streakAnalytics,
    monthly: monthlyAnalytics,
  })
  const repositoriesInsight = analyzeRepositories(data, request.period)
  const pullRequestsInsight = analyzePullRequests(data, request.period)
  const issuesInsight = analyzeIssues(data, request.period)
  const collaborationInsight = analyzeCollaboration({
    data,
    period: request.period,
    repositories: repositoriesInsight,
  })
  const commitTimeInsight = analyzeCommitTimes(
    data,
    request.period,
    DEFAULT_TIMEZONE
  )
  const personalityInsight = classifyDeveloperPersonality({
    commitTime: commitTimeInsight,
    pullRequests: pullRequestsInsight,
    collaboration: collaborationInsight,
    repositories: repositoriesInsight,
    streaks: streakAnalytics,
    isPreAccountYear: data.isPreAccountYear,
    calendarCoverage: data.coverage,
  })

  const extendedMetrics = [
    ...buildExtendedOverviewMetrics(overviewInsight),
    ...buildCollaborationMetrics({
      pullRequests: pullRequestsInsight,
      issues: issuesInsight,
    }),
    ...buildRepositoryMetrics(repositoriesInsight),
    {
      id: "coding-personality",
      label: "Developer personality",
      value: data.isPreAccountYear ? null : personalityInsight.label,
      coverage: personalityInsight.coverage,
      source: "github.analytics.personality",
      definition: personalityInsight.rule,
    },
  ]

  const metrics = [
    ...coreMetrics,
    ...streakMetrics,
    ...monthlyMetrics,
    ...extendedMetrics,
  ]

  const enrichedWarnings = [...data.warnings]
  if (
    !data.isPreAccountYear &&
    commitTimeInsight.coverage.status === "partial" &&
    !enrichedWarnings.some((w) =>
      w.includes("Based on accessible commit history")
    )
  ) {
    enrichedWarnings.push(commitTimeInsight.coverage.explanation)
  }

  const series: Record<string, DataSeries> = data.isPreAccountYear
    ? {}
    : {
        daily: buildDailySeries(data.days),
        monthly: {
          label: "Monthly public contributions (UTC)",
          points: monthlyAnalytics.monthlySeriesPoints,
        },
      }

  const scenes: Scene[] = []
  const periodSubtitle = request.period.isYearToDate
    ? `Year to date • through ${data.asOfDate} (UTC)`
    : `${request.period.year} (UTC)`

  scenes.push({
    id: "welcome",
    kind: "hero",
    title: `${data.profile.displayName}'s ${request.period.year} on GitHub`,
    subtitle: periodSubtitle,
    badge: "Public GitHub Recap",
  })

  if (data.isPreAccountYear) {
    scenes.push({
      id: "pre-account",
      kind: "message",
      title: `Account created in ${data.accountCreatedYear}`,
      description: `${data.profile.username} joined GitHub on ${data.accountCreatedDate} (UTC). Select ${data.accountCreatedYear} or a later year to view public activity.`,
      tone: "info",
    })
    scenes.push({
      id: "finale",
      kind: "summary",
      title: "Summary",
      subtitle: periodSubtitle,
      metricIds: [],
    })
  } else if (data.coverage === "unavailable") {
    scenes.push({
      id: "unavailable",
      kind: "message",
      title: "Contribution calendar unavailable",
      description:
        "Daily contribution history could not be verified for this period. Totals below reflect only available public data.",
      tone: "warning",
    })
    scenes.push({
      id: "finale",
      kind: "summary",
      title: "That's your year",
      subtitle: periodSubtitle,
      metricIds: ["annual-contributions"],
    })
  } else if (
    data.calendarTotalContributions === 0 &&
    data.observedDailySum === 0
  ) {
    scenes.push({
      id: "zero-activity",
      kind: "message",
      title: "Quiet year in public view",
      description: `No visible public GitHub contributions were recorded for ${data.profile.username} during ${periodSubtitle}.`,
      tone: "neutral",
    })
    scenes.push({
      id: "finale",
      kind: "summary",
      title: "That's your year",
      subtitle: periodSubtitle,
      metricIds: ["annual-contributions", "active-days"],
    })
  } else {
    scenes.push({
      id: "impact",
      kind: "metric",
      title: "Look what you built",
      subtitle:
        data.coverage === "partial"
          ? "Partial calendar coverage — observed public contributions"
          : "Public GitHub calendar contributions",
      metricIds: ["annual-contributions"],
    })

    scenes.push({
      id: "activity",
      kind: "heatmap",
      title: "Every day adds up",
      subtitle:
        data.coverage === "partial"
          ? "Observed daily activity (unknown days shown distinctly)"
          : "Daily public activity across the UTC calendar year",
      seriesId: "daily",
      metricIds: ["active-days"],
    })

    scenes.push({
      id: "consistency",
      kind: "metric",
      title: "You kept showing up",
      subtitle:
        data.coverage === "complete"
          ? "Active days and consistency across eligible UTC days"
          : "Consistency percentage omitted due to partial calendar coverage",
      metricIds:
        data.coverage === "complete"
          ? ["active-days", "eligible-days", "consistency"]
          : ["active-days", "eligible-days"],
    })

    scenes.push({
      id: "streak",
      kind: "metric",
      title: "One day at a time",
      subtitle:
        data.coverage === "partial"
          ? "Observed consecutive run (unknown gaps break streaks)"
          : "Longest consecutive active run and ending streak",
      metricIds: ["longest-streak", "longest-streak-span", "ending-streak"],
    })

    scenes.push({
      id: "peak",
      kind: "chart",
      title: monthlyAnalytics.busiestMonth
        ? `Peak month: ${monthlyAnalytics.busiestMonth.label}`
        : "Monthly rhythm",
      subtitle: monthlyAnalytics.favoriteWeekday
        ? `Most total activity fell on ${monthlyAnalytics.favoriteWeekday.weekday}s`
        : "Monthly public contribution distribution",
      seriesId: "monthly",
      chartType: "bar",
    })

    scenes.push({
      id: "collaboration",
      kind: "breakdown",
      title: "Building together",
      subtitle: "Public contribution categories recognized by GitHub",
      items: [
        {
          label: "Commit contributions",
          value: data.totals.commits,
          unit: "commits",
          coverage: data.coverage,
        },
        {
          label: "Pull requests opened",
          value: data.totals.pullRequestsOpened,
          unit: "PRs",
          coverage: data.coverage,
        },
        {
          label: "Issues opened",
          value: data.totals.issuesOpened,
          unit: "issues",
          coverage: data.coverage,
        },
        {
          label: "PR reviews",
          value: data.totals.pullRequestReviews,
          unit: "reviews",
          coverage: data.coverage,
        },
        {
          label: "Repositories created",
          value: data.totals.repositoriesCreated,
          unit: "repos",
          coverage: data.coverage,
        },
      ],
    })

    scenes.push({
      id: "finale",
      kind: "summary",
      title: "That's your year",
      subtitle: periodSubtitle,
      metricIds: [
        "annual-contributions",
        "active-days",
        "longest-streak",
        "commit-contributions",
        "pull-requests-opened",
      ],
    })
  }

  return recapSchema.parse({
    schemaVersion: SCHEMA_VERSION,
    algorithmVersion: ALGORITHM_VERSION,
    platform: "github",
    profile: {
      id: data.profile.id,
      username: data.profile.username,
      displayName: data.profile.displayName,
      ...(data.profile.avatarUrl ? { avatarUrl: data.profile.avatarUrl } : {}),
      profileUrl: data.profile.profileUrl,
    },
    period: request.period,
    coverage: data.coverage,
    generatedAt: data.fetchedAt,
    metrics,
    series,
    scenes,
    warnings: enrichedWarnings,
    insights: {
      overview: overviewInsight,
      pullRequests: pullRequestsInsight,
      issues: issuesInsight,
      repositories: repositoriesInsight,
      commitTime: commitTimeInsight,
      collaboration: collaborationInsight,
      personality: personalityInsight,
    },
  })
}

