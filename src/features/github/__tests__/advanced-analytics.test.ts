import { describe, expect, it } from "vitest"

import {
  analyzeCommitTimes,
  buildGitHubRecap,
  classifyDeveloperPersonality,
} from "@/features/github"
import type {
  GitHubEnrichmentRaw,
  GitHubRawResult,
} from "@/features/github/domain/github.types"
import { normalizeGitHubData } from "@/features/github/domain/normalize-github"
import { buildGitHubStoryManifest } from "@/features/github/scenes/build-story-manifest"
import { worldAtFrame } from "@/features/story-player/lib/story-manifest"
import { validateRecap, type RecapRequest } from "@/features/wrapped"
import { buildUtcYearPeriod, enumerateUtcDays } from "@/lib/dates"
import { rebucketTimestampsByTimezone } from "@/lib/timezone"

function makeEnrichment(
  overrides: Partial<GitHubEnrichmentRaw> = {}
): GitHubEnrichmentRaw {
  return {
    pullRequestsOpened: [],
    pullRequestsMerged: [],
    prSearchTruncated: false,
    prSearchAttempted: true,
    issuesOpened: [],
    issuesClosed: [],
    issuesInvolvedClosed: [],
    issueSearchTruncated: false,
    issueSearchAttempted: true,
    commits: [],
    commitScanAttempted: true,
    accessibleRepoCount: 1,
    scannedRepoCount: 1,
    inaccessibleRepoCount: 0,
    skippedPrivateRepoCount: 0,
    commitHistoryTruncated: false,
    ...overrides,
  }
}

function makeRawFixture(params: {
  year: number
  login?: string
  days?: Array<{ date: string; contributionCount: number }>
  commitsCount?: number
  prsCount?: number
  issuesCount?: number
  reviewsCount?: number
  restrictedCount?: number
  totalContributions?: number
  privateScopeAuthorized?: boolean
  commitByRepo?: Array<{
    nameWithOwner: string
    owner: string
    name: string
    language?: string | null
    isPrivate?: boolean
    commits: number
  }>
  enrichment?: Partial<GitHubEnrichmentRaw>
}): GitHubRawResult {
  const login = params.login ?? "devuser"
  const days =
    params.days ??
    enumerateUtcDays(`${params.year}-01-01`, `${params.year + 1}-01-01`).map(
      (date, index) => ({
        date,
        contributionCount: index % 2 === 0 ? 1 : 0,
      })
    )

  const weeks = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push({ contributionDays: days.slice(i, i + 7) })
  }
  const sum = days.reduce((acc, d) => acc + d.contributionCount, 0)

  const collection = {
    startedAt: `${params.year}-01-01T00:00:00.000Z`,
    endedAt: `${params.year}-12-31T23:59:59.999Z`,
    totalCommitContributions: params.commitsCount ?? 20,
    totalIssueContributions: params.issuesCount ?? 3,
    totalPullRequestContributions: params.prsCount ?? 4,
    totalPullRequestReviewContributions: params.reviewsCount ?? 5,
    totalRepositoryContributions: 1,
    restrictedContributionsCount: params.restrictedCount ?? 0,
    contributionCalendar: {
      totalContributions: params.totalContributions ?? sum,
      weeks,
    },
    commitContributionsByRepository: (params.commitByRepo ?? []).map((repo) => ({
      contributions: { totalCount: repo.commits },
      repository: {
        name: repo.name,
        nameWithOwner: repo.nameWithOwner,
        url: `https://github.com/${repo.nameWithOwner}`,
        description: null,
        isPrivate: repo.isPrivate ?? false,
        owner: { login: repo.owner },
        primaryLanguage: repo.language ? { name: repo.language } : null,
      },
    })),
  }

  return {
    user: {
      id: "U_123",
      login,
      name: "Dev User",
      avatarUrl: "https://avatars.githubusercontent.com/u/123",
      url: `https://github.com/${login}`,
      createdAt: "2020-01-01T00:00:00.000Z",
      contributionsCollection: collection,
    },
    collections: [collection],
    rateLimit: { cost: 1, remaining: 4990, resetAt: "2026-12-01T00:00:00Z" },
    fetchedAt: "2026-02-01T00:00:00.000Z",
    privateScopeAuthorized: params.privateScopeAuthorized ?? false,
    enrichment: makeEnrichment(params.enrichment),
  }
}

describe("Advanced GitHub Analytics — Enhancement Spec Section 20 Edge Cases", () => {
  it("handles PR cohort rules: prior-year opened merged this year, current-year opened merged next year, closed without merge, and zero opened PRs", () => {
    const repo = {
      name: "app",
      nameWithOwner: "devuser/app",
      url: "https://github.com/devuser/app",
      owner: { login: "devuser" },
      primaryLanguage: { name: "TypeScript" },
    }

    const raw = makeRawFixture({
      year: 2024,
      enrichment: {
        pullRequestsOpened: [
          // 1. Opened in 2024, merged in 2024 -> counts in opened, mergedInYear, and openedInYearMergedByCutoff
          {
            id: "PR_2024_MERGED",
            number: 10,
            createdAt: "2024-06-01T10:00:00Z",
            closedAt: "2024-06-02T10:00:00Z",
            mergedAt: "2024-06-02T10:00:00Z",
            merged: true,
            state: "MERGED",
            repository: repo,
          },
          // 2. Opened in Dec 2024, merged in Jan 2025 -> for 2024 recap, STILL OPEN at cutoff! Not merged in 2024!
          {
            id: "PR_2024_MERGED_NEXT_YEAR",
            number: 11,
            createdAt: "2024-12-28T23:00:00Z",
            closedAt: "2025-01-05T12:00:00Z",
            mergedAt: "2025-01-05T12:00:00Z",
            merged: true,
            state: "MERGED",
            repository: repo,
            timelineItems: {
              pageInfo: { hasPreviousPage: false },
              nodes: [],
            },
          },
          // 3. Opened in 2024, closed without merging -> closedWithoutMergeAtCutoff, NEVER counted as merged
          {
            id: "PR_2024_CLOSED_UNMERGED",
            number: 12,
            createdAt: "2024-07-10T10:00:00Z",
            closedAt: "2024-07-11T10:00:00Z",
            mergedAt: null,
            merged: false,
            state: "CLOSED",
            repository: repo,
          },
          // 4. Reopened PR: closed in Aug 2024, reopened in Sep 2024 -> STILL OPEN at 2024 cutoff!
          {
            id: "PR_2024_REOPENED",
            number: 13,
            createdAt: "2024-08-01T10:00:00Z",
            closedAt: null,
            mergedAt: null,
            merged: false,
            state: "OPEN",
            repository: repo,
            timelineItems: {
              pageInfo: { hasPreviousPage: false },
              nodes: [
                { __typename: "ClosedEvent", createdAt: "2024-08-15T10:00:00Z" },
                { __typename: "ReopenedEvent", createdAt: "2024-09-01T10:00:00Z" },
              ],
            },
          },
        ],
        // 5. Opened in Dec 2023, merged in Jan 2024 -> counts in 2024 mergedInYear, NOT openedInYear!
        pullRequestsMerged: [
          {
            id: "PR_2023_MERGED_IN_2024",
            number: 9,
            createdAt: "2023-12-20T10:00:00Z",
            closedAt: "2024-01-03T10:00:00Z",
            mergedAt: "2024-01-03T10:00:00Z",
            merged: true,
            state: "MERGED",
            repository: repo,
          },
        ],
      },
    })

    const request: RecapRequest = {
      platform: "github",
      username: "devuser",
      period: buildUtcYearPeriod(2024, new Date("2026-02-01T00:00:00Z")),
      visibility: "public",
    }

    const recap = validateRecap(
      buildGitHubRecap(normalizeGitHubData(raw, request), request)
    )
    const pr = recap.insights?.pullRequests
    expect(pr).toBeDefined()
    expect(pr?.openedInYear).toBe(4)
    expect(pr?.openedInYearMergedByCutoff).toBe(1)
    expect(pr?.mergedInYear).toBe(2) // PR #10 + PR #9 from 2023
    expect(pr?.stillOpenAtCutoff).toBe(2) // PR #11 (merged in 2025) + PR #13 (reopened)
    expect(pr?.closedWithoutMergeAtCutoff).toBe(1)
    // Cohort rate MUST be 1 / 4 * 100 = 25% (never mergedInYear/openedInYear = 50%!)
    expect(pr?.cohortMergeRatePercent).toBe(25)

    // Zero opened PRs edge case (even with 1 prior-year merged PR)
    const zeroOpenedRaw = makeRawFixture({
      year: 2024,
      prsCount: 0,
      enrichment: {
        pullRequestsOpened: [],
        pullRequestsMerged: [
          {
            id: "PR_PRIOR_ONLY",
            number: 1,
            createdAt: "2023-12-30T10:00:00Z",
            closedAt: "2024-01-02T10:00:00Z",
            mergedAt: "2024-01-02T10:00:00Z",
            merged: true,
            state: "MERGED",
            repository: repo,
          },
        ],
      },
    })
    const zeroRecap = validateRecap(
      buildGitHubRecap(normalizeGitHubData(zeroOpenedRaw, request), request)
    )
    expect(zeroRecap.insights?.pullRequests?.openedInYear).toBe(0)
    expect(zeroRecap.insights?.pullRequests?.mergedInYear).toBe(1)
    expect(zeroRecap.insights?.pullRequests?.cohortMergeRatePercent).toBeNull()
  })

  it("distinguishes authored issues closed by others, personally closed issues, state reasons, and reopened issues", () => {
    const repo = {
      name: "oss-lib",
      nameWithOwner: "oss-org/oss-lib",
      url: "https://github.com/oss-org/oss-lib",
      owner: { login: "oss-org" },
      primaryLanguage: { name: "Rust" },
    }

    const raw = makeRawFixture({
      year: 2025,
      enrichment: {
        issuesOpened: [
          // Authored by user, closed by maintainer ("someone-else") -> authoredClosed += 1, personallyClosed += 0
          {
            id: "ISS_1",
            number: 100,
            createdAt: "2025-02-01T10:00:00Z",
            closedAt: "2025-02-05T10:00:00Z",
            state: "CLOSED",
            stateReason: "COMPLETED",
            repository: repo,
            timelineItems: {
              pageInfo: { hasPreviousPage: false },
              nodes: [
                {
                  __typename: "ClosedEvent",
                  createdAt: "2025-02-05T10:00:00Z",
                  stateReason: "COMPLETED",
                  actor: { login: "maintainer" },
                },
              ],
            },
          },
          // Authored by user, closed NOT_PLANNED by user -> authoredClosed += 1, personallyClosed += 1
          {
            id: "ISS_2",
            number: 101,
            createdAt: "2025-03-01T10:00:00Z",
            closedAt: "2025-03-02T10:00:00Z",
            state: "CLOSED",
            stateReason: "NOT_PLANNED",
            repository: repo,
            timelineItems: {
              pageInfo: { hasPreviousPage: false },
              nodes: [
                {
                  __typename: "ClosedEvent",
                  createdAt: "2025-03-02T10:00:00Z",
                  stateReason: "NOT_PLANNED",
                  actor: { login: "DevUser" },
                },
              ],
            },
          },
          // Reopened issue: closed by devuser then reopened before cutoff -> openAtCutoff += 1, NOT closed
          {
            id: "ISS_3",
            number: 102,
            createdAt: "2025-04-01T10:00:00Z",
            closedAt: null,
            state: "OPEN",
            repository: repo,
            timelineItems: {
              pageInfo: { hasPreviousPage: false },
              nodes: [
                {
                  __typename: "ClosedEvent",
                  createdAt: "2025-04-05T10:00:00Z",
                  stateReason: "COMPLETED",
                  actor: { login: "devuser" },
                },
                {
                  __typename: "ReopenedEvent",
                  createdAt: "2025-04-10T10:00:00Z",
                },
              ],
            },
          },
        ],
        // Another person's issue closed personally by devuser
        issuesInvolvedClosed: [
          {
            id: "ISS_4",
            number: 205,
            createdAt: "2025-05-01T10:00:00Z",
            closedAt: "2025-05-03T10:00:00Z",
            state: "CLOSED",
            stateReason: "COMPLETED",
            repository: repo,
            timelineItems: {
              pageInfo: { hasPreviousPage: false },
              nodes: [
                {
                  __typename: "ClosedEvent",
                  createdAt: "2025-05-03T10:00:00Z",
                  stateReason: "COMPLETED",
                  actor: { login: "devuser" },
                },
              ],
            },
          },
        ],
      },
    })

    const request: RecapRequest = {
      platform: "github",
      username: "devuser",
      period: buildUtcYearPeriod(2025, new Date("2026-02-01T00:00:00Z")),
      visibility: "public",
    }

    const recap = validateRecap(
      buildGitHubRecap(normalizeGitHubData(raw, request), request)
    )
    const issues = recap.insights?.issues
    expect(issues?.openedInYear).toBe(3)
    expect(issues?.authoredClosedInYear).toBe(2)
    expect(issues?.openAtCutoff).toBe(1)
    expect(issues?.personallyClosedInYear).toBe(2) // ISS_2 + ISS_4 (ISS_1 closed by maintainer, ISS_3 reopened)
    expect(issues?.completedCount).toBe(1)
    expect(issues?.notPlannedCount).toBe(1)
  })

  it("ranks owned and external repositories accurately, preserves private redaction, and distinguishes aggregate private counts", () => {
    const raw = makeRawFixture({
      year: 2025,
      totalContributions: 120,
      restrictedCount: 40,
      privateScopeAuthorized: true,
      commitByRepo: [
        {
          nameWithOwner: "oss-org/core-engine",
          owner: "oss-org",
          name: "core-engine",
          language: "TypeScript",
          commits: 30,
        },
        {
          nameWithOwner: "devuser/yearbits",
          owner: "devuser",
          name: "yearbits",
          language: "TypeScript",
          commits: 20,
        },
        {
          nameWithOwner: "devuser/secret-startup",
          owner: "devuser",
          name: "secret-startup",
          language: "Python",
          isPrivate: true,
          commits: 10,
        },
      ],
    })

    const request: RecapRequest = {
      platform: "github",
      username: "devuser",
      period: buildUtcYearPeriod(2025, new Date("2026-02-01T00:00:00Z")),
      visibility: "public",
    }

    const recap = validateRecap(
      buildGitHubRecap(normalizeGitHubData(raw, request), request)
    )
    const overview = recap.insights?.overview
    expect(overview?.privateScopeIncluded).toBe(true)
    expect(overview?.privateContributions).toBe(40)
    expect(overview?.publicContributions).toBe(80)

    const repos = recap.insights?.repositories
    expect(repos?.mostContributedRepository?.nameWithOwner).toBe(
      "oss-org/core-engine"
    )
    expect(repos?.mostContributedRepository?.isOwnedByUser).toBe(false)
    expect(repos?.externalRepositoryContributions).toBe(40) // 30 core-engine + 10 redacted private
    expect(repos?.ownedRepositoryContributions).toBe(20)
    expect(JSON.stringify(recap)).not.toContain("secret-startup")

    // When NOT privateScopeAuthorized (public view), privateContributions must be null, never 0
    const publicOnlyRaw = makeRawFixture({
      year: 2025,
      totalContributions: 80,
      restrictedCount: 0,
      privateScopeAuthorized: false,
    })
    const publicRecap = validateRecap(
      buildGitHubRecap(normalizeGitHubData(publicOnlyRaw, request), request)
    )
    expect(publicRecap.insights?.overview?.privateContributions).toBeNull()
    expect(publicRecap.insights?.overview?.publicContributions).toBe(80)
  })

  it("deduplicates duplicate commit SHAs across branches, ignores non-authored/UTC-boundary/missing-authoredDate commits, and handles DST time zones cleanly", () => {
    const raw = makeRawFixture({
      year: 2025,
      commitsCount: 5,
      enrichment: {
        accessibleRepoCount: 1,
        scannedRepoCount: 1,
        commits: [
          // Duplicate SHA on two branches -> counted ONCE
          {
            oid: "sha-dup",
            authoredDate: "2025-03-09T06:30:00.000Z", // US Spring Forward (06:30Z = 01:30 EST in America/New_York)
            committedDate: "2025-03-09T12:00:00.000Z",
            author: { date: "2025-03-09T06:30:00.000Z", user: { login: "devuser" } },
            repoNameWithOwner: "devuser/app",
            repoIsPrivate: false,
          },
          {
            oid: "sha-dup",
            authoredDate: "2025-03-09T06:30:00.000Z",
            committedDate: "2025-03-09T12:00:00.000Z",
            author: { date: "2025-03-09T06:30:00.000Z", user: { login: "devuser" } },
            repoNameWithOwner: "devuser/app-fork",
            repoIsPrivate: false,
          },
          // Fall Back DST day in America/New_York: 2025-11-02T05:30:00Z = 01:30 EDT (before 02:00 fallback), 2025-11-02T06:30:00Z = 01:30 EST (after fallback)!
          {
            oid: "sha-dst-edt",
            authoredDate: "2025-11-02T05:30:00.000Z",
            author: { date: "2025-11-02T05:30:00.000Z", user: { login: "devuser" } },
            repoNameWithOwner: "devuser/app",
            repoIsPrivate: false,
          },
          // Boundary: 2024-12-31T23:59:59Z -> excluded from 2025
          {
            oid: "sha-prev-year",
            authoredDate: "2024-12-31T23:59:59.000Z",
            author: { date: "2024-12-31T23:59:59.000Z", user: { login: "devuser" } },
            repoNameWithOwner: "devuser/app",
            repoIsPrivate: false,
          },
          // Different commit author -> excluded
          {
            oid: "sha-other-user",
            authoredDate: "2025-05-01T10:00:00.000Z",
            author: { date: "2025-05-01T10:00:00.000Z", user: { login: "colleague" } },
            repoNameWithOwner: "devuser/app",
            repoIsPrivate: false,
          },
          // Missing authoredDate (only committedDate) -> MUST NOT mix committedDate!
          {
            oid: "sha-missing-authored",
            authoredDate: null,
            committedDate: "2025-06-01T15:00:00.000Z",
            author: { date: null, user: { login: "devuser" } },
            repoNameWithOwner: "devuser/app",
            repoIsPrivate: false,
          },
        ],
      },
    })

    const request: RecapRequest = {
      platform: "github",
      username: "devuser",
      period: buildUtcYearPeriod(2025, new Date("2026-02-01T00:00:00Z")),
      visibility: "public",
    }

    const normalized = normalizeGitHubData(raw, request)
    expect(normalized.commitHistory.records).toHaveLength(2)
    expect(normalized.commitHistory.missingTimestampCount).toBe(1)

    const utcClock = analyzeCommitTimes(normalized, request.period, "UTC")
    expect(utcClock.timezone).toBe("UTC")
    expect(utcClock.accessibleCommitCount).toBe(2)
    expect(utcClock.coverage.status).toBe("partial")
    expect(utcClock.coverage.explanation).toContain("Based on accessible commit history")

    // Half-hour offset Asia/Kolkata (+05:30): 06:30Z -> 12:00 IST, 05:30Z -> 11:00 IST
    const istClock = rebucketTimestampsByTimezone(
      utcClock.authoredTimestamps,
      "Asia/Kolkata"
    )
    expect(istClock.hourDistribution.find((h) => h.hour === 12)?.count).toBe(1)
    expect(istClock.hourDistribution.find((h) => h.hour === 11)?.count).toBe(1)

    // DST check in America/New_York: both 06:30Z (Mar 9 EST -05:00) and 05:30Z (Nov 2 EDT -04:00) map to 01:00 hour!
    const nyClock = rebucketTimestampsByTimezone(
      utcClock.authoredTimestamps,
      "America/New_York"
    )
    expect(nyClock.hourDistribution.find((h) => h.hour === 1)?.count).toBe(2)
    // Changing time zone does NOT mutate underlying annual calendar contributions
    expect(normalized.calendarTotalContributions).toBe(183)
  })

  it("classifies developer personalities deterministically with neutral fallback on small samples and YTD/leap years", () => {
    const leap2024Dates = enumerateUtcDays("2024-01-01", "2025-01-01")
    // 12 commits between 21:00 and 03:59 UTC (100% night/late-night, >= 15% late-night -> The Midnight Builder)
    const nightCommits = [
      ...Array.from({ length: 8 }, (_, idx) => ({
        oid: `n-${idx}`,
        authoredDate: `2024-02-29T22:${String(idx).padStart(2, "0")}:00.000Z`,
        author: { date: `2024-02-29T22:00:00.000Z`, user: { login: "devuser" } },
        repoNameWithOwner: "devuser/app",
        repoIsPrivate: false,
      })),
      ...Array.from({ length: 4 }, (_, idx) => ({
        oid: `ln-${idx}`,
        authoredDate: `2024-02-29T01:${String(idx).padStart(2, "0")}:00.000Z`,
        author: { date: `2024-02-29T01:00:00.000Z`, user: { login: "devuser" } },
        repoNameWithOwner: "devuser/app",
        repoIsPrivate: false,
      })),
    ]

    const nightRaw = makeRawFixture({
      year: 2024,
      days: leap2024Dates.map((date) => ({
        date,
        contributionCount: date === "2024-02-29" ? 12 : 0,
      })),
      commitsCount: 12,
      commitByRepo: [
        { name: "app", owner: "devuser", nameWithOwner: "devuser/app", commits: 12 },
        { name: "hidden", owner: "devuser", nameWithOwner: "devuser/hidden", commits: 9, isPrivate: true },
      ],
      enrichment: {
        commits: nightCommits,
        pullRequestsOpened: [{
          id: "PR_FIXTURE",
          number: 1,
          createdAt: "2024-02-29T22:00:00.000Z",
          closedAt: "2024-02-29T23:00:00.000Z",
          mergedAt: "2024-02-29T23:00:00.000Z",
          merged: true,
          state: "MERGED",
          repository: {
            name: "app",
            nameWithOwner: "devuser/app",
            url: "https://github.com/devuser/app",
            owner: { login: "devuser" },
          },
        }],
      },
    })

    const req2024: RecapRequest = {
      platform: "github",
      username: "devuser",
      period: buildUtcYearPeriod(2024, new Date("2026-02-01T00:00:00Z")),
      visibility: "public",
    }

    const recap2024 = validateRecap(
      buildGitHubRecap(normalizeGitHubData(nightRaw, req2024), req2024)
    )
    expect(recap2024.insights?.personality?.id).toBe("midnight-builder")
    expect(recap2024.insights?.personality?.label).toBe("The Midnight Builder")

    const story = buildGitHubStoryManifest(recap2024)
    expect(story.scenes.map(({ id }) => id)).toEqual([
      "arrival", "garden", "trail", "seasons", "bridge", "village",
      "projects", "rhythm", "clock", "badge", "finale", "departure",
    ])
    expect(story.totalFrames / story.fps).toBe(73)
    expect(story.audioCues.map(({ frame }) => frame)).toEqual(story.scenes.map(({ startFrame }) => startFrame))
    expect(JSON.parse(JSON.stringify(story))).toEqual(JSON.parse(JSON.stringify(buildGitHubStoryManifest(recap2024))))
    expect(JSON.stringify(story)).not.toMatch(/devuser\/hidden|authoredTimestamps|n-0/)
    const finale = story.scenes.find(({ id }) => id === "finale")!
    const arrival = story.scenes.find(({ id }) => id === "arrival")!
    const departure = story.scenes.at(-1)!
    expect(arrival.facts.length).toBeGreaterThan(0)
    expect(departure.id).toBe("departure")
    expect(departure.facts.length).toBeGreaterThanOrEqual(finale.facts.length)
    expect(departure.facts.map(({ label }) => label)).toContain("Developer personality")
    expect(worldAtFrame(story, finale.startFrame).world).toMatchObject({
      calendar: true, peakWeekday: 4, clockHour: 22, sky: "night", badge: "midnight-builder",
    })
    expect(worldAtFrame(story, finale.startFrame).world.flowers).toBeGreaterThan(0)
    expect(worldAtFrame(story, 0).world.flowers).toBe(0)

    // Zero contributions & insufficient commit sample in YTD 2026 -> neutral The Builder fallback
    const ytdReq: RecapRequest = {
      platform: "github",
      username: "devuser",
      period: buildUtcYearPeriod(2026, new Date("2026-03-15T12:00:00Z")),
      visibility: "public",
    }
    const ytdDates = enumerateUtcDays("2026-01-01", "2026-03-16")
    const zeroRaw = makeRawFixture({
      year: 2026,
      days: ytdDates.map((date) => ({ date, contributionCount: 0 })),
      commitsCount: 0,
      prsCount: 0,
      issuesCount: 0,
      reviewsCount: 0,
      totalContributions: 0,
    })
    const recapYtd = validateRecap(
      buildGitHubRecap(normalizeGitHubData(zeroRaw, ytdReq), ytdReq)
    )
    expect(recapYtd.coverage).toBe("complete")
    expect(recapYtd.insights?.overview?.totalContributions).toBe(0)
    expect(recapYtd.insights?.overview?.inactiveDays).toBe(ytdDates.length)
    expect(recapYtd.insights?.personality?.label).toBe("The Builder")
    const zeroStory = buildGitHubStoryManifest(recapYtd)
    expect(zeroStory.scenes.map(({ id }) => id)).toEqual(["arrival", "finale", "departure"])
    expect(zeroStory.scenes[1].narration).toMatch(/no visible contributions/i)

    // Calling classifier twice with identical input yields exact same result (determinism)
    const repeat = classifyDeveloperPersonality({
      commitTime: recap2024.insights!.commitTime!,
      pullRequests: recap2024.insights!.pullRequests!,
      collaboration: recap2024.insights!.collaboration!,
      repositories: recap2024.insights!.repositories!,
      streaks: {
        activeDays: 1,
        longestStreak: { length: 1, startDate: "2024-02-29", endDate: "2024-02-29" },
        endingStreak: 0,
        consistencyPercent: 0.3,
      },
      isPreAccountYear: false,
      calendarCoverage: "complete",
    })
    expect(repeat).toEqual(recap2024.insights?.personality)
  })
})

