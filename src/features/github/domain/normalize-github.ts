import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import type {
  GitHubRawResult,
  NormalizedContributionDay,
  NormalizedGitHubData,
} from "@/features/github/domain/github.types"
import type { Coverage, RecapRequest } from "@/features/wrapped"
import {
  enumerateUtcDays,
  resolveAccountPeriodEligibility,
} from "@/lib/dates"

function sanitizeAvatarUrl(rawUrl: string): string | undefined {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") {
      return undefined
    }
    const host = parsed.hostname.toLowerCase()
    if (!TRUSTED_AVATAR_HOSTS.includes(host as (typeof TRUSTED_AVATAR_HOSTS)[number])) {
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

/**
 * Normalizes raw GitHub GraphQL user and contributionsCollection data into
 * deterministic, public-safe, UTC-bounded daily records.
 */
export function normalizeGitHubData(
  raw: GitHubRawResult,
  request: RecapRequest
): NormalizedGitHubData {
  const { user, collections } = raw
  const { period } = request
  const warnings: string[] = []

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
      warnings,
      fetchedAt: raw.fetchedAt,
    }
  }

  const yearStartDate = `${period.year}-01-01`
  const nextYearStartDate = `${period.year + 1}-01-01`
  const eligibleStartDate = eligibility.eligibleStartDate ?? yearStartDate
  const eligibleEndExclusiveDate =
    eligibility.eligibleEndExclusiveDate ?? nextYearStartDate

  // Deduplicate calendar day entries strictly within [eligibleStartDate, eligibleEndExclusiveDate)
  // so out-of-range padding days and future dates are never counted as observed or inactive.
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
      // Pre-account day inside account creation year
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
    coverage === "complete" &&
    calendarTotalContributions !== observedDailySum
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
    totals,
    days,
    observedDayCount,
    expectedEligibleDayCount: expectedEligibleDates.length,
    missingEligibleDayCount,
    warnings,
    fetchedAt: raw.fetchedAt,
  }
}

