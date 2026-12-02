import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import {
  aggregateContributionRepositories,
  normalizeRepositoryMetadata,
} from "@/features/github/api/repositories.api"
import type {
  GitHubIssueRaw,
  GitHubPullRequestRaw,
  GitHubRawResult,
  NormalizedCommitRecord,
  NormalizedContributionDay,
  NormalizedGitHubData,
} from "@/features/github/domain/github.types"
import type { Coverage, RecapRequest } from "@/features/wrapped"
import {
  enumerateUtcDays,
  resolveAccountPeriodEligibility,
  toInclusiveUtcTimestamp,
} from "@/lib/dates"

function sanitizeAvatarUrl(rawUrl: string): string | undefined {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") {
      return undefined
    }
    const host = parsed.hostname.toLowerCase()
    if (
      !TRUSTED_AVATAR_HOSTS.includes(
        host as (typeof TRUSTED_AVATAR_HOSTS)[number]
      )
    ) {
      return undefined
    }
    return parsed.toString()
  } catch {
    return undefined
  }
}

function sanitizeProfileUrl(rawUrl: string, canonicalLogin: string): string {
  try {
    const parsed = new URL(rawUrl)
    if (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === "github.com"
    ) {
      return parsed.toString()
    }
  } catch {
    // Fallback to canonical URL below
  }
  return `https://github.com/${canonicalLogin}`
}

function redactPullRequestRepo(
  pr: GitHubPullRequestRaw,
  requestedUsername: string,
  privateCounter: { index: number }
): GitHubPullRequestRaw {
  if (!pr.repository.isPrivate) {
    return pr
  }
  const redacted = normalizeRepositoryMetadata(
    pr.repository,
    requestedUsername,
    privateCounter
  )
  return {
    ...pr,
    repository: {
      name: redacted.name,
      nameWithOwner: redacted.nameWithOwner,
      url: redacted.url,
      description: null,
      isPrivate: true,
      owner: { login: redacted.owner },
      primaryLanguage: redacted.primaryLanguage
        ? { name: redacted.primaryLanguage }
        : null,
    },
  }
}

function redactIssueRepo(
  issue: GitHubIssueRaw,
  requestedUsername: string,
  privateCounter: { index: number }
): GitHubIssueRaw {
  if (!issue.repository.isPrivate) {
    return issue
  }
  const redacted = normalizeRepositoryMetadata(
    issue.repository,
    requestedUsername,
    privateCounter
  )
  return {
    ...issue,
    repository: {
      name: redacted.name,
      nameWithOwner: redacted.nameWithOwner,
      url: redacted.url,
      description: null,
      isPrivate: true,
      owner: { login: redacted.owner },
      primaryLanguage: redacted.primaryLanguage
        ? { name: redacted.primaryLanguage }
        : null,
    },
  }
}

/**
 * Normalizes raw GitHub GraphQL user, contribution calendar, repository buckets,
 * pull requests, issues, and accessible commits into deterministic UTC-bounded records.
 */
export function normalizeGitHubData(
  raw: GitHubRawResult,
  request: RecapRequest
): NormalizedGitHubData {
  const { user, collections } = raw
  const { period } = request
  const warnings: string[] = []
  const privateScopeAuthorized = Boolean(raw.privateScopeAuthorized)

  const eligibility = resolveAccountPeriodEligibility(period, user.createdAt)
  const avatarUrl = sanitizeAvatarUrl(user.avatarUrl)
  const profileUrl = sanitizeProfileUrl(user.url, user.login)
  const displayName = user.name?.trim() || user.login

  const profile = {
    id: `github:${user.login.toLowerCase()}`,
    username: user.login,
    displayName,
    ...(avatarUrl ? { avatarUrl } : {}),
    profileUrl,
    createdAt: user.createdAt,
  }

  if (eligibility.isPreAccountYear) {
    warnings.push(
      `This GitHub account was created on ${eligibility.accountCreatedDate}, after ${period.year}.`
    )
    return {
      profile,
      isPreAccountYear: true,
      accountCreatedDate: eligibility.accountCreatedDate,
      accountCreatedYear: eligibility.accountCreatedYear,
      eligibleStartDate: null,
      eligibleEndExclusiveDate: null,
      asOfDate: eligibility.asOfDate,
      eligibleElapsedDays: 0,
      coverage: "unavailable",
      calendarTotalContributions: 0,
      observedDailySum: 0,
      hasCalendarDiscrepancy: false,
      privateScopeAuthorized,
      privateContributionsCount: null,
      publicContributionsCount: null,
      totals: {
        commits: 0,
        pullRequestsOpened: 0,
        issuesOpened: 0,
        pullRequestReviews: 0,
        repositoriesCreated: 0,
      },
      days: [],
      observedDayCount: 0,
      expectedEligibleDayCount: 0,
      missingEligibleDayCount: 0,
      repositories: [],
      pullRequests: {
        attempted: false,
        items: [],
        truncated: false,
      },
      issues: {
        attempted: false,
        authoredItems: [],
        involvedClosedItems: [],
        truncated: false,
      },
      commitHistory: {
        attempted: false,
        records: [],
        missingTimestampCount: 0,
        accessibleRepoCount: 0,
        scannedRepoCount: 0,
        inaccessibleRepoCount: 0,
        skippedPrivateRepoCount: 0,
        truncated: false,
      },
      warnings,
      fetchedAt: raw.fetchedAt,
    }
  }

  const yearStartDate = `${period.year}-01-01`
  const nextYearStartDate = `${period.year + 1}-01-01`
  const eligibleStartDate = eligibility.eligibleStartDate ?? yearStartDate
  const eligibleEndExclusiveDate =
    eligibility.eligibleEndExclusiveDate ?? nextYearStartDate

  const observedByDate = new Map<string, number>()

  for (const collection of collections) {
    for (const week of collection.contributionCalendar.weeks) {
      for (const day of week.contributionDays) {
        if (
          day.date >= eligibleStartDate &&
          day.date < eligibleEndExclusiveDate &&
          Number.isInteger(day.contributionCount) &&
          day.contributionCount >= 0
        ) {
          if (!observedByDate.has(day.date)) {
            observedByDate.set(day.date, day.contributionCount)
          }
        }
      }
    }
  }

  const fullYearDates = enumerateUtcDays(yearStartDate, nextYearStartDate)
  const expectedEligibleDates = enumerateUtcDays(
    eligibleStartDate,
    eligibleEndExclusiveDate
  )

  let observedDayCount = 0
  let missingEligibleDayCount = 0
  let observedDailySum = 0

  const days: NormalizedContributionDay[] = fullYearDates.map((date) => {
    if (date < eligibleStartDate) {
      return {
        date,
        count: null,
        status: "unknown",
      }
    }

    if (date >= eligibleEndExclusiveDate) {
      return {
        date,
        count: null,
        status: "future",
      }
    }

    const observed = observedByDate.get(date)
    if (observed === undefined) {
      missingEligibleDayCount += 1
      return {
        date,
        count: null,
        status: "unknown",
      }
    }

    observedDayCount += 1
    observedDailySum += observed
    return {
      date,
      count: observed,
      status: "observed",
    }
  })

  const primaryCollection = collections[0]
  const calendarTotalContributions =
    collections.length === 1
      ? primaryCollection.contributionCalendar.totalContributions
      : collections.reduce(
          (sum, col) => sum + col.contributionCalendar.totalContributions,
          0
        )

  const restrictedSum = collections.reduce(
    (sum, col) => sum + col.restrictedContributionsCount,
    0
  )
  const privateContributionsCount = privateScopeAuthorized ? restrictedSum : null
  const publicContributionsCount = privateScopeAuthorized
    ? Math.max(0, calendarTotalContributions - restrictedSum)
    : calendarTotalContributions

  const totals = {
    commits: collections.reduce((s, c) => s + c.totalCommitContributions, 0),
    pullRequestsOpened: collections.reduce(
      (s, c) => s + c.totalPullRequestContributions,
      0
    ),
    issuesOpened: collections.reduce((s, c) => s + c.totalIssueContributions, 0),
    pullRequestReviews: collections.reduce(
      (s, c) => s + c.totalPullRequestReviewContributions,
      0
    ),
    repositoriesCreated: collections.reduce(
      (s, c) => s + c.totalRepositoryContributions,
      0
    ),
  }

  let coverage: Coverage = "complete"
  if (observedDayCount === 0 && expectedEligibleDates.length > 0) {
    coverage = "unavailable"
    warnings.push(
      "Daily contribution calendar entries were unavailable from GitHub for this period."
    )
  } else if (missingEligibleDayCount > 0) {
    coverage = "partial"
    warnings.push(
      `${missingEligibleDayCount} expected day(s) in this period had missing calendar coverage and are marked unknown rather than zero.`
    )
  }

  const hasCalendarDiscrepancy =
    coverage === "complete" && calendarTotalContributions !== observedDailySum
  if (hasCalendarDiscrepancy) {
    warnings.push(
      "GitHub calendar total differs from the sum of daily counts under GitHub visibility rules."
    )
  }

  if (period.isYearToDate) {
    warnings.push(`Year to date through ${eligibility.asOfDate} (UTC).`)
  }

  if (eligibility.accountCreatedYear === period.year) {
    warnings.push(
      `Account created on ${eligibility.accountCreatedDate}; consistency and streak eligibility begin on that UTC date.`
    )
  }

  const repositories = aggregateContributionRepositories(collections, user.login)

  // Deduplicate PRs across opened + merged queries and redact any private metadata
  const enrichment = raw.enrichment
  const prPrivateCounter = { index: 0 }
  const prMap = new Map<string, GitHubPullRequestRaw>()
  for (const pr of enrichment?.pullRequestsOpened ?? []) {
    if (!prMap.has(pr.id)) {
      prMap.set(pr.id, redactPullRequestRepo(pr, user.login, prPrivateCounter))
    }
  }
  for (const pr of enrichment?.pullRequestsMerged ?? []) {
    if (!prMap.has(pr.id)) {
      prMap.set(pr.id, redactPullRequestRepo(pr, user.login, prPrivateCounter))
    }
  }

  // Deduplicate Issues across authored opened/closed and involved closed queries
  const issuePrivateCounter = { index: 0 }
  const authoredIssueMap = new Map<string, GitHubIssueRaw>()
  for (const issue of enrichment?.issuesOpened ?? []) {
    if (!authoredIssueMap.has(issue.id)) {
      authoredIssueMap.set(
        issue.id,
        redactIssueRepo(issue, user.login, issuePrivateCounter)
      )
    }
  }
  for (const issue of enrichment?.issuesClosed ?? []) {
    if (!authoredIssueMap.has(issue.id)) {
      authoredIssueMap.set(
        issue.id,
        redactIssueRepo(issue, user.login, issuePrivateCounter)
      )
    }
  }

  const involvedClosedMap = new Map<string, GitHubIssueRaw>()
  for (const issue of enrichment?.issuesInvolvedClosed ?? []) {
    if (!involvedClosedMap.has(issue.id)) {
      involvedClosedMap.set(
        issue.id,
        redactIssueRepo(issue, user.login, issuePrivateCounter)
      )
    }
  }

  // Normalize accessible public commit timestamps (author timestamps only, SHA-deduped, UTC range filtered)
  const startMs = Date.parse(period.start)
  const cutoffIso = period.isYearToDate
    ? period.asOf
    : toInclusiveUtcTimestamp(period.endExclusive)
  const cutoffMs = Date.parse(cutoffIso)
  const normalizedUsernameLower = user.login.toLowerCase()

  const commitByOid = new Map<string, NormalizedCommitRecord>()
  let missingTimestampCount = 0

  for (const rawCommit of enrichment?.commits ?? []) {
    if (rawCommit.repoIsPrivate) {
      continue
    }
    const commitAuthorLogin = rawCommit.author?.user?.login?.toLowerCase()
    if (commitAuthorLogin && commitAuthorLogin !== normalizedUsernameLower) {
      continue
    }

    const authorTimestamp =
      rawCommit.authoredDate ?? rawCommit.author?.date ?? null
    if (!authorTimestamp) {
      missingTimestampCount += 1
      continue
    }

    const authoredMs = Date.parse(authorTimestamp)
    if (Number.isNaN(authoredMs)) {
      missingTimestampCount += 1
      continue
    }

    const insideWindow = period.isYearToDate
      ? authoredMs >= startMs && authoredMs <= cutoffMs
      : authoredMs >= startMs && authoredMs < Date.parse(period.endExclusive)

    if (!insideWindow) {
      continue
    }

    if (!commitByOid.has(rawCommit.oid)) {
      commitByOid.set(rawCommit.oid, {
        oid: rawCommit.oid,
        authoredAt: new Date(authoredMs).toISOString(),
      })
    }
  }

  const commitRecords = Array.from(commitByOid.values()).sort((a, b) =>
    a.authoredAt.localeCompare(b.authoredAt)
  )

  return {
    profile,
    isPreAccountYear: false,
    accountCreatedDate: eligibility.accountCreatedDate,
    accountCreatedYear: eligibility.accountCreatedYear,
    eligibleStartDate,
    eligibleEndExclusiveDate,
    asOfDate: eligibility.asOfDate,
    eligibleElapsedDays: eligibility.eligibleElapsedDays,
    coverage,
    calendarTotalContributions,
    observedDailySum,
    hasCalendarDiscrepancy,
    privateScopeAuthorized,
    privateContributionsCount,
    publicContributionsCount,
    totals,
    days,
    observedDayCount,
    expectedEligibleDayCount: expectedEligibleDates.length,
    missingEligibleDayCount,
    repositories,
    pullRequests: {
      attempted: Boolean(enrichment?.prSearchAttempted),
      items: Array.from(prMap.values()),
      truncated: Boolean(enrichment?.prSearchTruncated),
      ...(enrichment?.prSearchPartialError
        ? { error: enrichment.prSearchPartialError }
        : {}),
    },
    issues: {
      attempted: Boolean(enrichment?.issueSearchAttempted),
      authoredItems: Array.from(authoredIssueMap.values()),
      involvedClosedItems: Array.from(involvedClosedMap.values()),
      truncated: Boolean(enrichment?.issueSearchTruncated),
      ...(enrichment?.issueSearchPartialError
        ? { error: enrichment.issueSearchPartialError }
        : {}),
    },
    commitHistory: {
      attempted: Boolean(enrichment?.commitScanAttempted),
      records: commitRecords,
      missingTimestampCount,
      accessibleRepoCount: enrichment?.accessibleRepoCount ?? 0,
      scannedRepoCount: enrichment?.scannedRepoCount ?? 0,
      inaccessibleRepoCount: enrichment?.inaccessibleRepoCount ?? 0,
      skippedPrivateRepoCount: enrichment?.skippedPrivateRepoCount ?? 0,
      truncated: Boolean(enrichment?.commitHistoryTruncated),
      ...(enrichment?.commitHistoryError
        ? { error: enrichment.commitHistoryError }
        : {}),
    },
    warnings,
    fetchedAt: raw.fetchedAt,
  }
}
