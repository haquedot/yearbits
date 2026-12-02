import type { Coverage } from "@/features/wrapped"

export interface GitHubContributionDayRaw {
  date: string
  contributionCount: number
}

export interface GitHubRepoMetadataRaw {
  name: string
  nameWithOwner: string
  url: string
  description?: string | null
  isPrivate?: boolean
  owner?: {
    login: string
  }
  primaryLanguage?: {
    name: string
  } | null
}

export interface GitHubRepoContributionBucketRaw {
  contributions: {
    totalCount: number
  }
  repository: GitHubRepoMetadataRaw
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
  commitContributionsByRepository?: GitHubRepoContributionBucketRaw[]
  pullRequestContributionsByRepository?: GitHubRepoContributionBucketRaw[]
  issueContributionsByRepository?: GitHubRepoContributionBucketRaw[]
  pullRequestReviewContributionsByRepository?: GitHubRepoContributionBucketRaw[]
}

export interface GitHubUserRaw {
  id?: string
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

export interface GitHubTimelineEventRaw {
  __typename?: string
  createdAt?: string
  stateReason?: string | null
  actor?: {
    login: string
  } | null
}

export interface GitHubPullRequestRaw {
  __typename?: string
  id: string
  number: number
  createdAt: string
  closedAt: string | null
  mergedAt: string | null
  merged: boolean
  state: string
  repository: GitHubRepoMetadataRaw
  timelineItems?: {
    pageInfo?: {
      hasPreviousPage: boolean
    }
    nodes?: Array<GitHubTimelineEventRaw | null> | null
  }
}

export interface GitHubIssueRaw {
  __typename?: string
  id: string
  number: number
  createdAt: string
  closedAt: string | null
  state: string
  stateReason?: string | null
  repository: GitHubRepoMetadataRaw
  timelineItems?: {
    pageInfo?: {
      hasPreviousPage: boolean
    }
    nodes?: Array<GitHubTimelineEventRaw | null> | null
  }
}

export interface GitHubCommitNodeRaw {
  oid: string
  authoredDate?: string | null
  committedDate?: string | null
  author?: {
    date?: string | null
    user?: {
      login: string
    } | null
  } | null
}

export interface GitHubRepoCommitRaw extends GitHubCommitNodeRaw {
  repoNameWithOwner: string
  repoIsPrivate: boolean
}

export interface GitHubEnrichmentRaw {
  pullRequestsOpened: GitHubPullRequestRaw[]
  pullRequestsMerged: GitHubPullRequestRaw[]
  prSearchTruncated: boolean
  prSearchPartialError?: string
  prSearchAttempted: boolean
  issuesOpened: GitHubIssueRaw[]
  issuesClosed: GitHubIssueRaw[]
  issuesInvolvedClosed: GitHubIssueRaw[]
  issueSearchTruncated: boolean
  issueSearchPartialError?: string
  issueSearchAttempted: boolean
  commits: GitHubRepoCommitRaw[]
  commitScanAttempted: boolean
  accessibleRepoCount: number
  scannedRepoCount: number
  inaccessibleRepoCount: number
  skippedPrivateRepoCount: number
  commitHistoryTruncated: boolean
  commitHistoryError?: string
}

export interface GitHubRawResult {
  user: GitHubUserRaw
  collections: GitHubContributionsCollectionRaw[]
  rateLimit: GitHubRateLimitInfo | null
  fetchedAt: string
  privateScopeAuthorized?: boolean
  enrichment?: GitHubEnrichmentRaw
}

export type NormalizedDayStatus = "observed" | "unknown" | "future"

export interface NormalizedContributionDay {
  date: string
  count: number | null
  status: NormalizedDayStatus
}

export interface NormalizedRepositoryBucket {
  nameWithOwner: string
  name: string
  owner: string
  url: string
  description: string | null
  primaryLanguage: string | null
  visibility: "public" | "private"
  isOwnedByUser: boolean
  commitContributions: number
  pullRequestCount: number
  issueCount: number
  reviewCount: number
}

export interface NormalizedCommitRecord {
  oid: string
  authoredAt: string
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
  privateScopeAuthorized: boolean
  privateContributionsCount: number | null
  publicContributionsCount: number | null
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
  repositories: NormalizedRepositoryBucket[]
  pullRequests: {
    attempted: boolean
    items: GitHubPullRequestRaw[]
    truncated: boolean
    error?: string
  }
  issues: {
    attempted: boolean
    authoredItems: GitHubIssueRaw[]
    involvedClosedItems: GitHubIssueRaw[]
    truncated: boolean
    error?: string
  }
  commitHistory: {
    attempted: boolean
    records: NormalizedCommitRecord[]
    missingTimestampCount: number
    accessibleRepoCount: number
    scannedRepoCount: number
    inaccessibleRepoCount: number
    skippedPrivateRepoCount: number
    truncated: boolean
    error?: string
  }
  warnings: string[]
  fetchedAt: string
}
