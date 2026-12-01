import type { Coverage } from "@/features/wrapped"

export interface GitHubContributionDayRaw {
  date: string
  contributionCount: number
}

export interface GitHubContributionsCollectionRaw {
  startedAt: string
  endedAt: string
  totalCommitContributions: number
  totalIssueContributions: number
  totalPullRequestContributions: number
  totalPullRequestReviewContributions: number
  totalRepositoryContributions: number
  restrictedContributionsCount: number
  contributionCalendar: {
    totalContributions: number
    weeks: Array<{
      contributionDays: GitHubContributionDayRaw[]
    }>
  }
}

export interface GitHubUserRaw {
  login: string
  name: string | null
  avatarUrl: string
  url: string
  createdAt: string
  contributionsCollection: GitHubContributionsCollectionRaw
}

export interface GitHubRateLimitInfo {
  cost: number
  remaining: number
  resetAt: string
}

export interface GitHubRawResult {
  user: GitHubUserRaw
  collections: GitHubContributionsCollectionRaw[]
  rateLimit: GitHubRateLimitInfo | null
  fetchedAt: string
}

export type NormalizedDayStatus = "observed" | "unknown" | "future"

export interface NormalizedContributionDay {
  date: string
  count: number | null
  status: NormalizedDayStatus
}

export interface NormalizedGitHubData {
  profile: {
    id: string
    username: string
    displayName: string
    avatarUrl?: string
    profileUrl: string
    createdAt: string
  }
  isPreAccountYear: boolean
  accountCreatedDate: string
  accountCreatedYear: number
  eligibleStartDate: string | null
  eligibleEndExclusiveDate: string | null
  asOfDate: string
  eligibleElapsedDays: number
  coverage: Coverage
  calendarTotalContributions: number
  observedDailySum: number
  hasCalendarDiscrepancy: boolean
  totals: {
    commits: number
    pullRequestsOpened: number
    issuesOpened: number
    pullRequestReviews: number
    repositoriesCreated: number
  }
  days: NormalizedContributionDay[]
  observedDayCount: number
  expectedEligibleDayCount: number
  missingEligibleDayCount: number
  warnings: string[]
  fetchedAt: string
}

