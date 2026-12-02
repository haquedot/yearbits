import { buildCoverageMeta } from "@/features/github/analytics/coverage.analytics"
import type { MonthlyActivityResult } from "@/features/github/analytics/monthly-activity"
import type { StreakAnalyticsResult } from "@/features/github/analytics/streaks"
import type { NormalizedGitHubData } from "@/features/github/domain/github.types"
import type {
  ContributionOverviewInsight,
  Coverage,
  Metric,
  Period,
} from "@/features/wrapped"

/**
 * Builds the extended ContributionOverviewInsight while strictly keeping
 * GitHub-recognized commit contributions distinct from independently retrieved commits.
 */
export function buildContributionOverviewInsight(params: {
  data: NormalizedGitHubData
  period: Period
  streaks: StreakAnalyticsResult
  monthly: MonthlyActivityResult
}): ContributionOverviewInsight {
  const { data, period, streaks, monthly } = params
  const status: Coverage = data.isPreAccountYear ? "unavailable" : data.coverage

  const inactiveDays =
    !data.isPreAccountYear && data.coverage === "complete"
      ? Math.max(0, data.eligibleElapsedDays - streaks.activeDays)
      : null

  const averagePerActiveDay =
    data.isPreAccountYear || status === "unavailable"
      ? null
      : streaks.activeDays > 0
        ? Number((data.calendarTotalContributions / streaks.activeDays).toFixed(1))
        : 0

  const independentlyRetrievedCommits = data.commitHistory.attempted
    ? data.commitHistory.records.length
    : null

  const explanation = data.isPreAccountYear
    ? `GitHub account created in ${data.accountCreatedYear}, after ${period.year}.`
    : status === "partial"
      ? "Calendar coverage had missing eligible days; unknown days are excluded from inactive counts and consistency."
      : status === "unavailable"
        ? "Contribution calendar data was unavailable for this period."
        : data.privateScopeAuthorized
          ? "Includes GitHub-recognized public and owner-authorized aggregate private contributions."
          : "Includes publicly visible GitHub contributions recognized by the contribution calendar."

  return {
    totalContributions: data.isPreAccountYear
      ? null
      : data.calendarTotalContributions,
    publicContributions: data.publicContributionsCount,
    privateContributions: data.privateContributionsCount,
    privateScopeIncluded: data.privateScopeAuthorized,
    commitContributions: data.isPreAccountYear ? null : data.totals.commits,
    independentlyRetrievedCommits,
    pullRequestContributions: data.isPreAccountYear
      ? null
      : data.totals.pullRequestsOpened,
    issueContributions: data.isPreAccountYear ? null : data.totals.issuesOpened,
    pullRequestReviewContributions: data.isPreAccountYear
      ? null
      : data.totals.pullRequestReviews,
    repositoriesCreated: data.isPreAccountYear
      ? null
      : data.totals.repositoriesCreated,
    activeDays: data.isPreAccountYear ? null : streaks.activeDays,
    inactiveDays,
    longestStreak: data.isPreAccountYear ? null : streaks.longestStreak.length,
    currentStreak: data.isPreAccountYear ? null : streaks.endingStreak,
    consistencyPercent: data.isPreAccountYear
      ? null
      : streaks.consistencyPercent,
    averagePerActiveDay,
    mostActiveDate: data.isPreAccountYear ? null : monthly.busiestDay,
    mostActiveMonth: data.isPreAccountYear ? null : monthly.busiestMonth,
    mostActiveWeekday: data.isPreAccountYear ? null : monthly.favoriteWeekday,
    coverage: buildCoverageMeta({
      status,
      source: "github.contributionsCollection",
      period,
      retrievedAt: data.fetchedAt,
      truncated: false,
      explanation,
    }),
  }
}

/**
 * Derives additional overview Metric records for backward-compatible Metric[] lists.
 */
export function buildExtendedOverviewMetrics(
  overview: ContributionOverviewInsight
): Metric[] {
  const metaCoverage = overview.coverage.status

  return [
    {
      id: "inactive-days",
      label: "Inactive days",
      value: overview.inactiveDays,
      unit: "days",
      coverage: overview.inactiveDays === null ? "unavailable" : metaCoverage,
      source: "github.contributionCalendar.weeks",
      definition:
        "Observed eligible UTC days with zero recorded contributions (excludes unknown/future dates).",
    },
    {
      id: "average-per-active-day",
      label: "Avg per active day",
      value: overview.averagePerActiveDay,
      unit: "contributions",
      coverage:
        overview.averagePerActiveDay === null ? "unavailable" : metaCoverage,
      source: "github.contributionCalendar",
      definition:
        "Annual recognized contributions divided by observed active days.",
    },
  ]
}

