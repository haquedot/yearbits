import type {
  Coverage,
  Period,
  PlatformId,
} from "@/features/wrapped/contracts/provider"
import type { Scene } from "@/features/wrapped/contracts/scene"
import type {
  HourDistributionBucket,
  TimeOfDayBucket,
  WeekdayDistributionBucket,
} from "@/lib/timezone"

export interface Metric {
  id: string
  label: string
  value: number | string | null
  unit?: string
  coverage: Coverage
  source: string
  definition: string
}

export interface PublicProfile {
  id: string
  username: string
  displayName: string
  avatarUrl?: string
  profileUrl: string
}

export interface SeriesPoint {
  x: string
  y: number | null
  level?: 0 | 1 | 2 | 3 | 4 | "unknown" | "future"
  label?: string
}

export interface DataSeries {
  label: string
  points: SeriesPoint[]
}

export interface MetricCoverageMeta {
  status: Coverage
  source: string
  reportingPeriod: {
    start: string
    endExclusive: string
    asOf: string
    isYearToDate: boolean
  }
  accessibleRepoCount?: number
  retrievedSampleSize?: number
  truncated: boolean
  explanation: string
  retrievedAt: string
}

export interface ContributionOverviewInsight {
  totalContributions: number | null
  publicContributions: number | null
  privateContributions: number | null
  privateScopeIncluded: boolean
  commitContributions: number | null
  independentlyRetrievedCommits: number | null
  pullRequestContributions: number | null
  issueContributions: number | null
  pullRequestReviewContributions: number | null
  repositoriesCreated: number | null
  activeDays: number | null
  inactiveDays: number | null
  longestStreak: number | null
  currentStreak: number | null
  consistencyPercent: number | null
  averagePerActiveDay: number | null
  mostActiveDate: { date: string; count: number } | null
  mostActiveMonth: { monthKey: string; label: string; count: number } | null
  mostActiveWeekday: { weekday: string; count: number } | null
  coverage: MetricCoverageMeta
}

export interface RepoActivitySummary {
  nameWithOwner: string
  owner: string
  name: string
  url: string
  count: number
  visibility: "public" | "private" | "unknown"
}

export interface PullRequestAnalyticsInsight {
  openedInYear: number | null
  mergedInYear: number | null
  openedInYearMergedByCutoff: number | null
  stillOpenAtCutoff: number | null
  closedWithoutMergeAtCutoff: number | null
  cohortMergeRatePercent: number | null
  reviewsSubmitted: number | null
  topRepositories: RepoActivitySummary[]
  historicalStateReliability: "exact" | "partial" | "unavailable"
  coverage: MetricCoverageMeta
}

export interface IssueAnalyticsInsight {
  openedInYear: number | null
  authoredClosedInYear: number | null
  openAtCutoff: number | null
  personallyClosedInYear: number | null
  completedCount: number | null
  notPlannedCount: number | null
  topRepositories: RepoActivitySummary[]
  coverage: MetricCoverageMeta
}

export interface RepositoryContributionEntry {
  nameWithOwner: string
  name: string
  owner: string
  url: string
  description: string | null
  primaryLanguage: string | null
  commitContributions: number
  pullRequestCount: number
  issueCount: number
  reviewCount: number
  totalMeasuredContributions: number
  percentageOfAttributedActivity: number
  visibility: "public" | "private"
  isOwnedByUser: boolean
  coverage: Coverage
}

export interface LanguageBreakdownEntry {
  name: string
  contributions: number
  percentage: number
}

export interface RepositoryAnalyticsInsight {
  rankingDefinition: string
  mostContributedRepository: RepositoryContributionEntry | null
  topRepositories: RepositoryContributionEntry[]
  totalRepositoriesContributed: number | null
  ownedRepositoryContributions: number
  externalRepositoryContributions: number
  languageBreakdown: LanguageBreakdownEntry[]
  coverage: MetricCoverageMeta
}

export interface MonthlyCommitPoint {
  monthKey: string
  label: string
  count: number
}

export interface CommitTimeAnalyticsInsight {
  timezone: string
  timestampDefinition: string
  accessibleCommitCount: number
  inaccessibleRepoCount: number
  skippedPrivateRepoCount: number
  missingTimestampCount: number
  weekdayDistribution: WeekdayDistributionBucket[]
  hourDistribution: HourDistributionBucket[]
  dayHourMatrix: number[][]
  timeOfDayBreakdown: TimeOfDayBucket[]
  weekdayVsWeekend: {
    weekdayCount: number
    weekendCount: number
    weekdayPercent: number
    weekendPercent: number
  }
  monthlyCommitDistribution: MonthlyCommitPoint[]
  mostActiveWeekday: {
    weekdayIndex: number
    weekday: string
    count: number
  } | null
  mostActiveHour: {
    hour: number
    label: string
    count: number
  } | null
  peakWindow: {
    startHour: number
    endHour: number
    label: string
    count: number
  } | null
  authoredTimestamps: string[]
  coverage: MetricCoverageMeta
}

export interface CollaborationAnalyticsInsight {
  pullRequestReviews: number | null
  collaboratedRepositoriesCount: number | null
  externalRepositoriesCount: number | null
  externalContributionsCount: number | null
  coverage: MetricCoverageMeta
}

export interface DeveloperPersonalityInsight {
  id: string
  label: string
  rule: string
  factualSummary: string
  basedOnAccessibleCommitsOnly: boolean
  coverage: Coverage
}

export interface RecapInsights {
  overview?: ContributionOverviewInsight
  pullRequests?: PullRequestAnalyticsInsight
  issues?: IssueAnalyticsInsight
  repositories?: RepositoryAnalyticsInsight
  commitTime?: CommitTimeAnalyticsInsight
  collaboration?: CollaborationAnalyticsInsight
  personality?: DeveloperPersonalityInsight
}

export interface Recap {
  schemaVersion: 1
  algorithmVersion: string
  platform: PlatformId
  profile: PublicProfile
  period: Period
  coverage: Coverage
  generatedAt: string
  metrics: Metric[]
  series: Record<string, DataSeries>
  scenes: Scene[]
  warnings: string[]
  insights?: RecapInsights
}
