import { buildCoverageMeta } from "@/features/github/analytics/coverage.analytics"
import { normalizeRepositoryMetadata } from "@/features/github/api/repositories.api"
import type {
  GitHubIssueRaw,
  GitHubPullRequestRaw,
  GitHubTimelineEventRaw,
  NormalizedGitHubData,
} from "@/features/github/domain/github.types"
import type {
  CollaborationAnalyticsInsight,
  Coverage,
  IssueAnalyticsInsight,
  Metric,
  Period,
  PullRequestAnalyticsInsight,
  RepoActivitySummary,
  RepositoryAnalyticsInsight,
} from "@/features/wrapped"

function isWithinCutoff(
  timestampMs: number,
  cutoffMs: number,
  isYearToDate: boolean
): boolean {
  if (Number.isNaN(timestampMs)) {
    return false
  }
  return isYearToDate ? timestampMs <= cutoffMs : timestampMs < cutoffMs
}

function isWithinPeriod(
  timestampIso: string | null | undefined,
  startMs: number,
  cutoffMs: number,
  isYearToDate: boolean
): boolean {
  if (!timestampIso) {
    return false
  }
  const ms = Date.parse(timestampIso)
  if (Number.isNaN(ms)) {
    return false
  }
  return ms >= startMs && isWithinCutoff(ms, cutoffMs, isYearToDate)
}

interface SortedTimelineEvent {
  type: "closed" | "reopened"
  timestampMs: number
  actorLogin: string | null
  stateReason: string | null
}

function extractTimelineEventsBeforeCutoff(
  events: ReadonlyArray<GitHubTimelineEventRaw | null> | null | undefined,
  cutoffMs: number,
  isYearToDate: boolean
): SortedTimelineEvent[] {
  const result: SortedTimelineEvent[] = []
  for (const raw of events ?? []) {
    if (!raw || !raw.createdAt) {
      continue
    }
    const ts = Date.parse(raw.createdAt)
    if (!isWithinCutoff(ts, cutoffMs, isYearToDate)) {
      continue
    }
    const isClosed =
      raw.__typename === "ClosedEvent" ||
      raw.actor !== undefined ||
      raw.stateReason !== undefined
    const isReopened = raw.__typename === "ReopenedEvent"
    if (!isClosed && !isReopened) {
      continue
    }
    result.push({
      type: isReopened ? "reopened" : "closed",
      timestampMs: ts,
      actorLogin: raw.actor?.login ?? null,
      stateReason: raw.stateReason ?? null,
    })
  }
  result.sort((a, b) => a.timestampMs - b.timestampMs)
  return result
}

function topRepoSummaries(
  counts: Map<string, RepoActivitySummary>
): RepoActivitySummary[] {
  return Array.from(counts.values())
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count
      }
      return a.nameWithOwner.localeCompare(b.nameWithOwner)
    })
    .slice(0, 5)
}

function bumpRepoSummary(
  map: Map<string, RepoActivitySummary>,
  repoRaw: GitHubPullRequestRaw["repository"] | GitHubIssueRaw["repository"],
  requestedUsername: string,
  privateCounter: { index: number }
) {
  const meta = normalizeRepositoryMetadata(
    repoRaw,
    requestedUsername,
    privateCounter
  )
  const existing = map.get(meta.nameWithOwner)
  if (existing) {
    existing.count += 1
  } else {
    map.set(meta.nameWithOwner, {
      nameWithOwner: meta.nameWithOwner,
      owner: meta.owner,
      name: meta.name,
      url: meta.url,
      count: 1,
      visibility: meta.visibility,
    })
  }
}

/**
 * Analyzes authored pull requests with strict same-year cohort merge rates and
 * historical cutoff state reconstruction. Never infers merges from closed state.
 */
export function analyzePullRequests(
  data: NormalizedGitHubData,
  period: Period
): PullRequestAnalyticsInsight {
  if (data.isPreAccountYear) {
    return {
      openedInYear: null,
      mergedInYear: null,
      openedInYearMergedByCutoff: null,
      stillOpenAtCutoff: null,
      closedWithoutMergeAtCutoff: null,
      cohortMergeRatePercent: null,
      reviewsSubmitted: null,
      topRepositories: [],
      historicalStateReliability: "unavailable",
      coverage: buildCoverageMeta({
        status: "unavailable",
        source: "github.search.pullRequests",
        period,
        retrievedAt: data.fetchedAt,
        explanation: `Account created in ${data.accountCreatedYear}, after ${period.year}.`,
      }),
    }
  }

  if (!data.pullRequests.attempted) {
    return {
      openedInYear: null,
      mergedInYear: null,
      openedInYearMergedByCutoff: null,
      stillOpenAtCutoff: null,
      closedWithoutMergeAtCutoff: null,
      cohortMergeRatePercent: null,
      reviewsSubmitted: data.totals.pullRequestReviews,
      topRepositories: [],
      historicalStateReliability: "unavailable",
      coverage: buildCoverageMeta({
        status: "unavailable",
        source: "github.search.pullRequests",
        period,
        retrievedAt: data.fetchedAt,
        explanation:
          "Pull request search enrichment was not executed for this snapshot.",
      }),
    }
  }

  const startMs = Date.parse(period.start)
  const cutoffIso = period.isYearToDate ? period.asOf : period.endExclusive
  const cutoffMs = Date.parse(cutoffIso)

  let openedInYear = 0
  let mergedInYear = 0
  let openedInYearMergedByCutoff = 0
  let stillOpenAtCutoff = 0
  let closedWithoutMergeAtCutoff = 0
  let timelineTruncated = false

  const repoCounts = new Map<string, RepoActivitySummary>()
  const privateCounter = { index: 0 }

  for (const pr of data.pullRequests.items) {
    const createdInWindow = isWithinPeriod(
      pr.createdAt,
      startMs,
      cutoffMs,
      period.isYearToDate
    )
    const mergedMs = pr.mergedAt ? Date.parse(pr.mergedAt) : Number.NaN
    const mergedInWindow =
      pr.merged === true &&
      !Number.isNaN(mergedMs) &&
      mergedMs >= startMs &&
      isWithinCutoff(mergedMs, cutoffMs, period.isYearToDate)

    if (mergedInWindow) {
      mergedInYear += 1
    }

    if (!createdInWindow) {
      continue
    }

    openedInYear += 1
    bumpRepoSummary(
      repoCounts,
      pr.repository,
      data.profile.username,
      privateCounter
    )

    // Strictly verify merge flag + timestamp <= cutoff (never treat closed === merged)
    if (mergedInWindow) {
      openedInYearMergedByCutoff += 1
      continue
    }

    if (pr.timelineItems?.pageInfo?.hasPreviousPage) {
      timelineTruncated = true
    }

    const timelineEvents = extractTimelineEventsBeforeCutoff(
      pr.timelineItems?.nodes,
      cutoffMs,
      period.isYearToDate
    )

    if (timelineEvents.length > 0) {
      const latest = timelineEvents[timelineEvents.length - 1]
      if (latest?.type === "closed") {
        closedWithoutMergeAtCutoff += 1
      } else {
        stillOpenAtCutoff += 1
      }
      continue
    }

    // Fallback when no timeline events exist before cutoff
    if (pr.closedAt) {
      const closedMs = Date.parse(pr.closedAt)
      if (isWithinCutoff(closedMs, cutoffMs, period.isYearToDate)) {
        closedWithoutMergeAtCutoff += 1
      } else {
        // Closed or merged after reporting cutoff; open at cutoff unless prior close history omitted
        if (!pr.timelineItems) {
          timelineTruncated = true
        }
        stillOpenAtCutoff += 1
      }
    } else {
      stillOpenAtCutoff += 1
    }
  }

  const cohortMergeRatePercent =
    openedInYear > 0
      ? Number(((openedInYearMergedByCutoff / openedInYear) * 100).toFixed(1))
      : null

  const hasError = Boolean(data.pullRequests.error)
  const isTruncated = data.pullRequests.truncated || timelineTruncated
  const status: Coverage =
    hasError && data.pullRequests.items.length === 0
      ? "unavailable"
      : isTruncated || hasError
        ? "partial"
        : "complete"

  const historicalStateReliability: PullRequestAnalyticsInsight["historicalStateReliability"] =
    status === "unavailable"
      ? "unavailable"
      : isTruncated || hasError
        ? "partial"
        : "exact"

  const explanation =
    status === "unavailable"
      ? `Pull request search failed: ${data.pullRequests.error ?? "unavailable"}.`
      : status === "partial"
        ? "Based on accessible paginated pull request search results; pagination caps or partial timeline history may omit some older state transitions."
        : "Cohort merge rate divides PRs opened in the year and merged by the reporting cutoff by total PRs opened in the year."

  return {
    openedInYear: status === "unavailable" ? null : openedInYear,
    mergedInYear: status === "unavailable" ? null : mergedInYear,
    openedInYearMergedByCutoff:
      status === "unavailable" ? null : openedInYearMergedByCutoff,
    stillOpenAtCutoff: status === "unavailable" ? null : stillOpenAtCutoff,
    closedWithoutMergeAtCutoff:
      status === "unavailable" ? null : closedWithoutMergeAtCutoff,
    cohortMergeRatePercent:
      status === "unavailable" ? null : cohortMergeRatePercent,
    reviewsSubmitted: data.totals.pullRequestReviews,
    topRepositories: topRepoSummaries(repoCounts),
    historicalStateReliability,
    coverage: buildCoverageMeta({
      status,
      source: "github.search.pullRequests",
      period,
      retrievedAt: data.fetchedAt,
      retrievedSampleSize: data.pullRequests.items.length,
      truncated: isTruncated,
      explanation,
    }),
  }
}

/**
 * Analyzes authored issues and closing events with clear separation between:
 * issues opened, authored issues closed by cutoff, and issues personally closed by the user.
 */
export function analyzeIssues(
  data: NormalizedGitHubData,
  period: Period
): IssueAnalyticsInsight {
  if (data.isPreAccountYear) {
    return {
      openedInYear: null,
      authoredClosedInYear: null,
      openAtCutoff: null,
      personallyClosedInYear: null,
      completedCount: null,
      notPlannedCount: null,
      topRepositories: [],
      coverage: buildCoverageMeta({
        status: "unavailable",
        source: "github.search.issues",
        period,
        retrievedAt: data.fetchedAt,
        explanation: `Account created in ${data.accountCreatedYear}, after ${period.year}.`,
      }),
    }
  }

  if (!data.issues.attempted) {
    return {
      openedInYear: null,
      authoredClosedInYear: null,
      openAtCutoff: null,
      personallyClosedInYear: null,
      completedCount: null,
      notPlannedCount: null,
      topRepositories: [],
      coverage: buildCoverageMeta({
        status: "unavailable",
        source: "github.search.issues",
        period,
        retrievedAt: data.fetchedAt,
        explanation: "Issue search enrichment was not executed for this snapshot.",
      }),
    }
  }

  const startMs = Date.parse(period.start)
  const cutoffIso = period.isYearToDate ? period.asOf : period.endExclusive
  const cutoffMs = Date.parse(cutoffIso)
  const normalizedUserLower = data.profile.username.toLowerCase()

  let openedInYear = 0
  let authoredClosedInYear = 0
  let openAtCutoff = 0
  let completedCount = 0
  let notPlannedCount = 0
  let timelineTruncated = false

  const repoCounts = new Map<string, RepoActivitySummary>()
  const privateCounter = { index: 0 }

  // Map deduplicating issues where user closed them (authored + involved)
  const personallyClosedIssueIds = new Set<string>()
  let observedClosedEvents = 0
  let observedActorsCount = 0

  const inspectClosingActor = (
    issue: GitHubIssueRaw,
    effectiveClosedEvent: SortedTimelineEvent | null
  ) => {
    if (!effectiveClosedEvent) {
      return
    }
    observedClosedEvents += 1
    if (effectiveClosedEvent.actorLogin) {
      observedActorsCount += 1
      if (effectiveClosedEvent.actorLogin.toLowerCase() === normalizedUserLower) {
        personallyClosedIssueIds.add(issue.id)
      }
    }
  }

  for (const issue of data.issues.authoredItems) {
    const createdInWindow = isWithinPeriod(
      issue.createdAt,
      startMs,
      cutoffMs,
      period.isYearToDate
    )

    if (createdInWindow) {
      openedInYear += 1
    }

    bumpRepoSummary(
      repoCounts,
      issue.repository,
      data.profile.username,
      privateCounter
    )

    if (issue.timelineItems?.pageInfo?.hasPreviousPage) {
      timelineTruncated = true
    }

    const timelineEvents = extractTimelineEventsBeforeCutoff(
      issue.timelineItems?.nodes,
      cutoffMs,
      period.isYearToDate
    )

    if (timelineEvents.length > 0) {
      const latest = timelineEvents[timelineEvents.length - 1]
      if (latest?.type === "closed") {
        if (latest.timestampMs >= startMs) {
          authoredClosedInYear += 1
          const reason = (
            latest.stateReason ?? issue.stateReason
          )?.toUpperCase()
          if (reason === "COMPLETED") {
            completedCount += 1
          } else if (reason === "NOT_PLANNED") {
            notPlannedCount += 1
          }
          inspectClosingActor(issue, latest)
        }
      } else if (createdInWindow) {
        // Latest action before/at cutoff was REOPENED
        openAtCutoff += 1
      }
      continue
    }

    // Fallback if timeline events absent
    if (issue.closedAt) {
      const closedMs = Date.parse(issue.closedAt)
      if (
        !Number.isNaN(closedMs) &&
        isWithinCutoff(closedMs, cutoffMs, period.isYearToDate)
      ) {
        if (closedMs >= startMs) {
          authoredClosedInYear += 1
          const reason = issue.stateReason?.toUpperCase()
          if (reason === "COMPLETED") {
            completedCount += 1
          } else if (reason === "NOT_PLANNED") {
            notPlannedCount += 1
          }
        }
      } else if (createdInWindow) {
        if (!issue.timelineItems) {
          timelineTruncated = true
        }
        openAtCutoff += 1
      }
    } else if (createdInWindow) {
      openAtCutoff += 1
    }
  }

  // Also check involvedClosedItems for issues closed personally by user (even if authored by someone else)
  for (const issue of data.issues.involvedClosedItems) {
    if (issue.timelineItems?.pageInfo?.hasPreviousPage) {
      timelineTruncated = true
    }
    const timelineEvents = extractTimelineEventsBeforeCutoff(
      issue.timelineItems?.nodes,
      cutoffMs,
      period.isYearToDate
    )
    const latest = timelineEvents[timelineEvents.length - 1]
    if (latest?.type === "closed" && latest.timestampMs >= startMs) {
      inspectClosingActor(issue, latest)
    }
  }

  const hasError = Boolean(data.issues.error)
  const totalSample =
    data.issues.authoredItems.length + data.issues.involvedClosedItems.length
  const isTruncated = data.issues.truncated || timelineTruncated

  const status: Coverage =
    hasError && totalSample === 0
      ? "unavailable"
      : isTruncated || hasError
        ? "partial"
        : "complete"

  const personallyClosedInYear =
    status === "unavailable"
      ? null
      : observedClosedEvents > 0 && observedActorsCount === 0
        ? null
        : personallyClosedIssueIds.size

  const explanation =
    status === "unavailable"
      ? `Issue search failed: ${data.issues.error ?? "unavailable"}.`
      : personallyClosedInYear === null
        ? "Closing actor details were unavailable for closed issues in this snapshot."
        : status === "partial"
          ? "Based on accessible paginated issue search results; closing actor counts reflect retrieved issue timelines within search limits."
          : "Distinguishes issues authored by the user, authored issues closed within the reporting period, and issues personally closed by a verified ClosedEvent actor."

  return {
    openedInYear: status === "unavailable" ? null : openedInYear,
    authoredClosedInYear:
      status === "unavailable" ? null : authoredClosedInYear,
    openAtCutoff: status === "unavailable" ? null : openAtCutoff,
    personallyClosedInYear,
    completedCount: status === "unavailable" ? null : completedCount,
    notPlannedCount: status === "unavailable" ? null : notPlannedCount,
    topRepositories: topRepoSummaries(repoCounts),
    coverage: buildCoverageMeta({
      status,
      source: "github.search.issues",
      period,
      retrievedAt: data.fetchedAt,
      retrievedSampleSize: totalSample,
      truncated: isTruncated,
      explanation,
    }),
  }
}

/**
 * Derives overall collaboration insight combining PR reviews and external repository participation.
 */
export function analyzeCollaboration(params: {
  data: NormalizedGitHubData
  period: Period
  repositories: RepositoryAnalyticsInsight
}): CollaborationAnalyticsInsight {
  const { data, period, repositories } = params

  if (data.isPreAccountYear) {
    return {
      pullRequestReviews: null,
      collaboratedRepositoriesCount: null,
      externalRepositoriesCount: null,
      externalContributionsCount: null,
      coverage: buildCoverageMeta({
        status: "unavailable",
        source: "github.contributionsCollection",
        period,
        retrievedAt: data.fetchedAt,
        explanation: `Account created in ${data.accountCreatedYear}, after ${period.year}.`,
      }),
    }
  }

  const externalRepos = data.repositories.filter(
    (repo) =>
      !repo.isOwnedByUser &&
      repo.commitContributions +
        repo.pullRequestCount +
        repo.issueCount +
        repo.reviewCount >
        0
  )

  return {
    pullRequestReviews: data.totals.pullRequestReviews,
    collaboratedRepositoriesCount: repositories.totalRepositoriesContributed,
    externalRepositoriesCount: externalRepos.length,
    externalContributionsCount: repositories.externalRepositoryContributions,
    coverage: buildCoverageMeta({
      status: data.coverage,
      source: "github.contributionsCollection",
      period,
      retrievedAt: data.fetchedAt,
      accessibleRepoCount: repositories.totalRepositoriesContributed ?? undefined,
      truncated: repositories.coverage.truncated,
      explanation:
        "Summarizes pull request reviews and measured activity in external user or organization repositories.",
    }),
  }
}

export function buildCollaborationMetrics(params: {
  pullRequests: PullRequestAnalyticsInsight
  issues: IssueAnalyticsInsight
}): Metric[] {
  const { pullRequests, issues } = params

  return [
    {
      id: "pull-requests-merged",
      label: "Pull requests merged",
      value: pullRequests.mergedInYear,
      unit: "PRs",
      coverage: pullRequests.coverage.status,
      source: "github.search.pullRequests",
      definition:
        "Authored pull requests verified merged within the reporting period (includes PRs opened earlier and merged this year).",
    },
    {
      id: "pr-merge-rate",
      label: "PR cohort merge rate",
      value: pullRequests.cohortMergeRatePercent,
      unit: "%",
      coverage:
        pullRequests.cohortMergeRatePercent === null
          ? "unavailable"
          : pullRequests.coverage.status,
      source: "github.search.pullRequests",
      definition:
        "Percentage of PRs opened during the year that were merged by the reporting cutoff.",
    },
    {
      id: "authored-issues-closed",
      label: "Authored issues closed",
      value: issues.authoredClosedInYear,
      unit: "issues",
      coverage: issues.coverage.status,
      source: "github.search.issues",
      definition:
        "Issues authored by the user that were verified closed by the reporting cutoff.",
    },
    {
      id: "issues-personally-closed",
      label: "Issues closed by you",
      value: issues.personallyClosedInYear,
      unit: "issues",
      coverage:
        issues.personallyClosedInYear === null
          ? "unavailable"
          : issues.coverage.status,
      source: "github.search.issues.timelineItems",
      definition:
        "Issues where a verified ClosedEvent identifies the requested user as closing actor.",
    },
  ]
}

