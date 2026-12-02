import { DEFAULT_TIMEZONE } from "@/config/app"
import { buildCoverageMeta } from "@/features/github/analytics/coverage.analytics"
import type { NormalizedGitHubData } from "@/features/github/domain/github.types"
import type {
  CommitTimeAnalyticsInsight,
  Coverage,
  MonthlyCommitPoint,
  Period,
} from "@/features/wrapped"
import {
  normalizeTimezone,
  rebucketTimestampsByTimezone,
} from "@/lib/timezone"

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

const TIMESTAMP_DEFINITION =
  "Uses Git commit author timestamps (authoredDate) strictly filtered to the reporting period; does not mix committer dates or interpret commit timestamps as coding session start/end times."

function buildMonthlyCommitDistribution(
  timestamps: readonly string[],
  year: number,
  timezone: string
): MonthlyCommitPoint[] {
  const counts = new Array<number>(12).fill(0)
  const monthFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "numeric",
  })

  for (const ts of timestamps) {
    const ms = Date.parse(ts)
    if (Number.isNaN(ms)) {
      continue
    }
    const parts = monthFmt.formatToParts(new Date(ms))
    const monthPart = parts.find((p) => p.type === "month")?.value
    const monthIndex = Number(monthPart) - 1
    if (monthIndex >= 0 && monthIndex < 12) {
      counts[monthIndex] = (counts[monthIndex] ?? 0) + 1
    }
  }

  return MONTH_LABELS.map((label, idx) => ({
    monthKey: `${year}-${String(idx + 1).padStart(2, "0")}`,
    label,
    count: counts[idx] ?? 0,
  }))
}

/**
 * Analyzes deduplicated accessible commit author timestamps in the selected IANA time zone.
 * Preserves "Based on accessible commit history." coverage labeling when partial.
 */
export function analyzeCommitTimes(
  data: NormalizedGitHubData,
  period: Period,
  requestedTimezone: string = DEFAULT_TIMEZONE
): CommitTimeAnalyticsInsight {
  const timezone = normalizeTimezone(requestedTimezone)
  const authoredTimestamps = data.commitHistory.records.map((r) => r.authoredAt)
  const bucketed = rebucketTimestampsByTimezone(authoredTimestamps, timezone)
  const monthlyCommitDistribution = buildMonthlyCommitDistribution(
    authoredTimestamps,
    period.year,
    timezone
  )

  const accessibleCommitCount = bucketed.sampleCount
  const {
    attempted,
    inaccessibleRepoCount,
    skippedPrivateRepoCount,
    missingTimestampCount,
    accessibleRepoCount,
    truncated,
    error,
  } = data.commitHistory

  const hasRepoCommitContributions = data.totals.commits > 0
  const hasPartialConditions =
    truncated ||
    inaccessibleRepoCount > 0 ||
    skippedPrivateRepoCount > 0 ||
    missingTimestampCount > 0 ||
    Boolean(error) ||
    (hasRepoCommitContributions && accessibleCommitCount < data.totals.commits)

  let status: Coverage
  if (data.isPreAccountYear || (!attempted && hasRepoCommitContributions)) {
    status = "unavailable"
  } else if (
    hasRepoCommitContributions &&
    accessibleCommitCount === 0 &&
    (inaccessibleRepoCount > 0 || skippedPrivateRepoCount > 0 || Boolean(error))
  ) {
    status = "unavailable"
  } else if (hasPartialConditions && accessibleCommitCount > 0) {
    status = "partial"
  } else if (!attempted && !hasRepoCommitContributions) {
    status = data.coverage
  } else if (hasRepoCommitContributions && accessibleCommitCount === 0) {
    status = "unavailable"
  } else {
    status = "complete"
  }

  let explanation: string
  if (status === "unavailable") {
    explanation = error
      ? `Commit history was unavailable: ${error}`
      : skippedPrivateRepoCount > 0
        ? "Only private or inaccessible repositories had commit contributions; hourly timestamps are unavailable."
        : "No accessible commit timestamps were available for this reporting period."
  } else if (status === "partial") {
    const reasons: string[] = []
    if (truncated) {
      reasons.push("repository or commit sample cap reached")
    }
    if (inaccessibleRepoCount > 0) {
      reasons.push(`${inaccessibleRepoCount} repository/repositories inaccessible`)
    }
    if (skippedPrivateRepoCount > 0) {
      reasons.push(
        `${skippedPrivateRepoCount} private repository/repositories excluded`
      )
    }
    if (missingTimestampCount > 0) {
      reasons.push(`${missingTimestampCount} commit(s) missing author timestamps`)
    }
    explanation =
      reasons.length > 0
        ? `Based on accessible commit history (${reasons.join("; ")}).`
        : "Based on accessible commit history."
  } else {
    explanation =
      accessibleCommitCount > 0
        ? "Computed from accessible public default-branch commit author timestamps."
        : "No accessible commits recorded during this reporting period."
  }

  return {
    timezone,
    timestampDefinition: TIMESTAMP_DEFINITION,
    accessibleCommitCount,
    inaccessibleRepoCount,
    skippedPrivateRepoCount,
    missingTimestampCount: missingTimestampCount + bucketed.invalidTimestampCount,
    weekdayDistribution: bucketed.weekdayDistribution,
    hourDistribution: bucketed.hourDistribution,
    dayHourMatrix: bucketed.dayHourMatrix,
    timeOfDayBreakdown: bucketed.timeOfDayBreakdown,
    weekdayVsWeekend: bucketed.weekdayVsWeekend,
    monthlyCommitDistribution,
    mostActiveWeekday: bucketed.mostActiveWeekday,
    mostActiveHour: bucketed.mostActiveHour,
    peakWindow: bucketed.peakWindow,
    authoredTimestamps,
    coverage: buildCoverageMeta({
      status,
      source: "github.repository.defaultBranchRef.history",
      period,
      retrievedAt: data.fetchedAt,
      accessibleRepoCount,
      retrievedSampleSize: accessibleCommitCount,
      truncated,
      explanation,
    }),
  }
}

