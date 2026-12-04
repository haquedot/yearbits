import { describe, expect, it } from "vitest"

import {
  analyzeMonthlyActivity,
  analyzeStreaks,
  buildGitHubRecap,
} from "@/features/github"
import type { GitHubRawResult } from "@/features/github/domain/github.types"
import { normalizeGitHubData } from "@/features/github/domain/normalize-github"
import { validateRecap, type RecapRequest } from "@/features/wrapped"
import { buildUtcYearPeriod, enumerateUtcDays } from "@/lib/dates"

function makeRawResult(
  days: Array<{ date: string; contributionCount: number }>,
  overrides: {
    login?: string
    name?: string | null
    avatarUrl?: string
    createdAt?: string
    totalContributions?: number
    commits?: number
    prs?: number
    issues?: number
    reviews?: number
    repos?: number
    restricted?: number
  } = {}
): GitHubRawResult {
  const weeks = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push({ contributionDays: days.slice(i, i + 7) })
  }
  const sum = days.reduce((acc, d) => acc + d.contributionCount, 0)

  return {
    user: {
      login: overrides.login ?? "OctoCat",
      name: overrides.name === undefined ? "The Octocat" : overrides.name,
      avatarUrl:
        overrides.avatarUrl ?? "https://avatars.githubusercontent.com/u/583231",
      url: `https://github.com/${overrides.login ?? "OctoCat"}`,
      createdAt: overrides.createdAt ?? "2020-01-01T00:00:00.000Z",
      contributionsCollection: {
        startedAt: "2024-01-01T00:00:00.000Z",
        endedAt: "2024-12-31T23:59:59.999Z",
        totalCommitContributions: overrides.commits ?? sum,
        totalIssueContributions: overrides.issues ?? 2,
        totalPullRequestContributions: overrides.prs ?? 3,
        totalPullRequestReviewContributions: overrides.reviews ?? 4,
        totalRepositoryContributions: overrides.repos ?? 1,
        restrictedContributionsCount: overrides.restricted ?? 0,
        contributionCalendar: {
          totalContributions: overrides.totalContributions ?? sum,
          weeks,
        },
      },
    },
    collections: [],
    rateLimit: { cost: 1, remaining: 4999, resetAt: "2026-01-01T01:00:00Z" },
    fetchedAt: "2026-01-02T00:00:00.000Z",
  }
}

function withCollections(raw: GitHubRawResult): GitHubRawResult {
  return {
    ...raw,
    collections: [raw.user.contributionsCollection],
  }
}

describe("GitHub normalization and pure analytics engine", () => {
  it("handles leap year 2024, deduplicates dates, excludes out-of-range padding, and keeps calendar total authoritative", () => {
    const leapDates = enumerateUtcDays("2024-01-01", "2025-01-01")
    expect(leapDates).toHaveLength(366)

    // Include padding days outside 2024 and a duplicate 2024-02-29 entry
    const rawDays = [
      { date: "2023-12-31", contributionCount: 99 },
      ...leapDates.map((date) => ({
        date,
        contributionCount: date === "2024-02-29" ? 5 : date === "2024-03-01" ? 5 : 0,
      })),
      { date: "2024-02-29", contributionCount: 5 },
      { date: "2025-01-01", contributionCount: 88 },
    ]

    const raw = withCollections(
      makeRawResult(rawDays, {
        totalContributions: 15, // differs from observed sum 10 under visibility rules
        restricted: 5,
      })
    )

    const request: RecapRequest = {
      platform: "github",
      username: "octocat",
      period: buildUtcYearPeriod(2024, new Date("2026-01-02T00:00:00.000Z")),
      visibility: "public",
    }

    const normalized = normalizeGitHubData(raw, request)
    expect(normalized.coverage).toBe("complete")
    expect(normalized.observedDayCount).toBe(366)
    expect(normalized.observedDailySum).toBe(10)
    expect(normalized.calendarTotalContributions).toBe(15)
    expect(normalized.hasCalendarDiscrepancy).toBe(true)
    expect(normalized.warnings.some((w) => w.includes("differs"))).toBe(true)

    const recap = validateRecap(buildGitHubRecap(normalized, request))
    const annualMetric = recap.metrics.find((m) => m.id === "annual-contributions")
    expect(annualMetric?.value).toBe(15)

    const streakMetric = recap.metrics.find((m) => m.id === "longest-streak")
    expect(streakMetric?.value).toBe(2)
    expect(recap.metrics.find((m) => m.id === "longest-streak-span")?.value).toBe(
      "2024-02-29 to 2024-03-01"
    )

    // Tie-breaking: Feb (5) and Mar (5) tie -> Feb wins earliest; 2024-02-29 wins earliest busiest day
    expect(recap.metrics.find((m) => m.id === "busiest-month")?.value).toBe("Feb")
    expect(recap.metrics.find((m) => m.id === "busiest-day")?.value).toBe(
      "2024-02-29"
    )
  })

  it("treats missing days as unknown rather than zero, breaks streaks across gaps, and suppresses consistency", () => {
    // Provide Jan 1..Jan 5 except Jan 3 is missing in 2025
    const days = [
      { date: "2025-01-01", contributionCount: 3 },
      { date: "2025-01-02", contributionCount: 2 },
      // 2025-01-03 missing
      { date: "2025-01-04", contributionCount: 4 },
      { date: "2025-01-05", contributionCount: 0 },
    ]
    const raw = withCollections(makeRawResult(days))
    const request: RecapRequest = {
      platform: "github",
      username: "octocat",
      period: buildUtcYearPeriod(2025, new Date("2026-01-02T00:00:00.000Z")),
      visibility: "public",
    }

    const normalized = normalizeGitHubData(raw, request)
    expect(normalized.coverage).toBe("partial")
    const jan3 = normalized.days.find((d) => d.date === "2025-01-03")
    expect(jan3).toEqual({ date: "2025-01-03", count: null, status: "unknown" })

    const streaks = analyzeStreaks(
      normalized.days,
      normalized.eligibleElapsedDays,
      normalized.coverage,
      normalized.eligibleEndExclusiveDate
    )
    expect(streaks.activeDays).toBe(3)
    expect(streaks.longestStreak).toEqual({
      length: 2,
      startDate: "2025-01-01",
      endDate: "2025-01-02",
    })
    expect(streaks.consistencyPercent).toBeNull()

    const recap = buildGitHubRecap(normalized, request)
    expect(recap.metrics.find((m) => m.id === "consistency")?.value).toBeNull()
  })

  it("handles zero-activity, pre-account, YTD future cutoff, and untrusted avatar hosts safely", () => {
    const clock = new Date("2026-02-10T10:00:00.000Z")

    // Pre-account year
    const preRaw = withCollections(
      makeRawResult([], {
        createdAt: "2025-05-01T00:00:00.000Z",
        avatarUrl: "https://evil.example.com/avatar.png",
      })
    )
    const preReq: RecapRequest = {
      platform: "github",
      username: "octocat",
      period: buildUtcYearPeriod(2024, clock),
      visibility: "public",
    }
    const preNorm = normalizeGitHubData(preRaw, preReq)
    expect(preNorm.isPreAccountYear).toBe(true)
    expect(preNorm.profile.avatarUrl).toBeUndefined()
    const preRecap = validateRecap(buildGitHubRecap(preNorm, preReq))
    expect(preRecap.scenes.map((s) => s.kind)).toEqual([
      "hero",
      "message",
      "summary",
    ])

    // Zero activity in YTD 2026 (through 2026-02-10)
    const ytdDates = enumerateUtcDays("2026-01-01", "2026-02-11")
    const zeroRaw = withCollections(
      makeRawResult(
        [
          ...ytdDates.map((date) => ({ date, contributionCount: 0 })),
          { date: "2026-12-25", contributionCount: 50 }, // future date ignored
        ],
        { createdAt: "2020-01-01T00:00:00.000Z", totalContributions: 0 }
      )
    )
    const ytdReq: RecapRequest = {
      platform: "github",
      username: "octocat",
      period: buildUtcYearPeriod(2026, clock),
      visibility: "public",
    }
    const zeroNorm = normalizeGitHubData(zeroRaw, ytdReq)
    expect(zeroNorm.coverage).toBe("complete")
    expect(zeroNorm.observedDayCount).toBe(41)
    expect(
      zeroNorm.days.find((d) => d.date === "2026-12-25")?.status
    ).toBe("future")

    const monthly = analyzeMonthlyActivity(zeroNorm.days, 2026)
    expect(monthly.months.find((m) => m.monthKey === "2026-12")?.total).toBeNull()

    const zeroRecap = validateRecap(buildGitHubRecap(zeroNorm, ytdReq))
    expect(zeroRecap.scenes.map((s) => s.kind)).toEqual([
      "hero",
      "message",
      "summary",
    ])
  })
})

