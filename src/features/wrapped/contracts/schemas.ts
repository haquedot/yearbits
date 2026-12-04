import { z } from "zod"

import { DEFAULT_TIMEZONE, SCHEMA_VERSION } from "@/config/app"
import { PLATFORM_IDS } from "@/features/wrapped/contracts/provider"
import type { Recap } from "@/features/wrapped/contracts/recap"

export const platformIdSchema = z.enum(PLATFORM_IDS)

export const coverageSchema = z.enum(["complete", "partial", "unavailable"])

export const periodSchema = z.object({
  year: z.number().int().min(1970).max(9999),
  start: z.string().datetime(),
  endExclusive: z.string().datetime(),
  asOf: z.string().datetime(),
  timezone: z.literal(DEFAULT_TIMEZONE),
  isYearToDate: z.boolean(),
})

export const recapRequestSchema = z.object({
  platform: platformIdSchema,
  username: z.string().trim().min(1).max(128),
  period: periodSchema,
  visibility: z.enum(["public", "owner-aggregate"]),
})

export const metricSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.union([z.number(), z.string(), z.null()]),
  unit: z.string().min(1).optional(),
  coverage: coverageSchema,
  source: z.string().min(1),
  definition: z.string().min(1),
})

export const publicProfileSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().optional(),
  profileUrl: z.string().url(),
})

export const seriesPointSchema = z.object({
  x: z.string().min(1),
  y: z.union([z.number(), z.null()]),
  level: z
    .union([
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal("unknown"),
      z.literal("future"),
    ])
    .optional(),
  label: z.string().optional(),
})

export const dataSeriesSchema = z.object({
  label: z.string().min(1),
  points: z.array(seriesPointSchema),
})

export const breakdownItemSchema = z.object({
  label: z.string().min(1),
  value: z.union([z.number(), z.null()]),
  unit: z.string().min(1).optional(),
  coverage: coverageSchema,
})

export const metricCoverageMetaSchema = z.object({
  status: coverageSchema,
  source: z.string().min(1),
  reportingPeriod: z.object({
    start: z.string().min(1),
    endExclusive: z.string().min(1),
    asOf: z.string().min(1),
    isYearToDate: z.boolean(),
  }),
  accessibleRepoCount: z.number().int().min(0).optional(),
  retrievedSampleSize: z.number().int().min(0).optional(),
  truncated: z.boolean(),
  explanation: z.string().min(1),
  retrievedAt: z.string().min(1),
})

export const repoActivitySummarySchema = z.object({
  nameWithOwner: z.string().min(1),
  owner: z.string().min(1),
  name: z.string().min(1),
  url: z.string().url(),
  count: z.number().int().min(0),
  visibility: z.enum(["public", "private", "unknown"]),
})

export const contributionOverviewInsightSchema = z.object({
  totalContributions: z.number().int().min(0).nullable(),
  publicContributions: z.number().int().min(0).nullable(),
  privateContributions: z.number().int().min(0).nullable(),
  privateScopeIncluded: z.boolean(),
  commitContributions: z.number().int().min(0).nullable(),
  independentlyRetrievedCommits: z.number().int().min(0).nullable(),
  pullRequestContributions: z.number().int().min(0).nullable(),
  issueContributions: z.number().int().min(0).nullable(),
  pullRequestReviewContributions: z.number().int().min(0).nullable(),
  repositoriesCreated: z.number().int().min(0).nullable(),
  activeDays: z.number().int().min(0).nullable(),
  inactiveDays: z.number().int().min(0).nullable(),
  longestStreak: z.number().int().min(0).nullable(),
  currentStreak: z.number().int().min(0).nullable(),
  consistencyPercent: z.number().min(0).max(100).nullable(),
  averagePerActiveDay: z.number().min(0).nullable(),
  mostActiveDate: z
    .object({ date: z.string().min(1), count: z.number().int().min(0) })
    .nullable(),
  mostActiveMonth: z
    .object({
      monthKey: z.string().min(1),
      label: z.string().min(1),
      count: z.number().int().min(0),
    })
    .nullable(),
  mostActiveWeekday: z
    .object({ weekday: z.string().min(1), count: z.number().int().min(0) })
    .nullable(),
  coverage: metricCoverageMetaSchema,
})

export const pullRequestAnalyticsInsightSchema = z.object({
  openedInYear: z.number().int().min(0).nullable(),
  mergedInYear: z.number().int().min(0).nullable(),
  openedInYearMergedByCutoff: z.number().int().min(0).nullable(),
  stillOpenAtCutoff: z.number().int().min(0).nullable(),
  closedWithoutMergeAtCutoff: z.number().int().min(0).nullable(),
  cohortMergeRatePercent: z.number().min(0).max(100).nullable(),
  reviewsSubmitted: z.number().int().min(0).nullable(),
  topRepositories: z.array(repoActivitySummarySchema),
  historicalStateReliability: z.enum(["exact", "partial", "unavailable"]),
  coverage: metricCoverageMetaSchema,
})

export const issueAnalyticsInsightSchema = z.object({
  openedInYear: z.number().int().min(0).nullable(),
  authoredClosedInYear: z.number().int().min(0).nullable(),
  openAtCutoff: z.number().int().min(0).nullable(),
  personallyClosedInYear: z.number().int().min(0).nullable(),
  completedCount: z.number().int().min(0).nullable(),
  notPlannedCount: z.number().int().min(0).nullable(),
  topRepositories: z.array(repoActivitySummarySchema),
  coverage: metricCoverageMetaSchema,
})

export const repositoryContributionEntrySchema = z.object({
  nameWithOwner: z.string().min(1),
  name: z.string().min(1),
  owner: z.string().min(1),
  url: z.string().url(),
  description: z.string().nullable(),
  primaryLanguage: z.string().nullable(),
  commitContributions: z.number().int().min(0),
  pullRequestCount: z.number().int().min(0),
  issueCount: z.number().int().min(0),
  reviewCount: z.number().int().min(0),
  totalMeasuredContributions: z.number().int().min(0),
  percentageOfAttributedActivity: z.number().min(0).max(100),
  visibility: z.enum(["public", "private"]),
  isOwnedByUser: z.boolean(),
  coverage: coverageSchema,
})

export const repositoryAnalyticsInsightSchema = z.object({
  rankingDefinition: z.string().min(1),
  mostContributedRepository: repositoryContributionEntrySchema.nullable(),
  topRepositories: z.array(repositoryContributionEntrySchema),
  totalRepositoriesContributed: z.number().int().min(0).nullable(),
  ownedRepositoryContributions: z.number().int().min(0),
  externalRepositoryContributions: z.number().int().min(0),
  languageBreakdown: z.array(
    z.object({
      name: z.string().min(1),
      contributions: z.number().int().min(0),
      percentage: z.number().min(0).max(100),
    })
  ),
  coverage: metricCoverageMetaSchema,
})

export const codingTimeCategoryIdSchema = z.enum([
  "early-morning",
  "morning",
  "afternoon",
  "evening",
  "night",
  "late-night",
])

export const commitTimeAnalyticsInsightSchema = z.object({
  timezone: z.string().min(1),
  timestampDefinition: z.string().min(1),
  accessibleCommitCount: z.number().int().min(0),
  inaccessibleRepoCount: z.number().int().min(0),
  skippedPrivateRepoCount: z.number().int().min(0),
  missingTimestampCount: z.number().int().min(0),
  weekdayDistribution: z.array(
    z.object({
      weekdayIndex: z.number().int().min(0).max(6),
      weekday: z.string().min(1),
      count: z.number().int().min(0),
      percentage: z.number().min(0).max(100),
    })
  ),
  hourDistribution: z.array(
    z.object({
      hour: z.number().int().min(0).max(23),
      label: z.string().min(1),
      count: z.number().int().min(0),
      percentage: z.number().min(0).max(100),
    })
  ),
  dayHourMatrix: z.array(z.array(z.number().int().min(0))),
  timeOfDayBreakdown: z.array(
    z.object({
      id: codingTimeCategoryIdSchema,
      label: z.string().min(1),
      hourRange: z.string().min(1),
      count: z.number().int().min(0),
      percentage: z.number().min(0).max(100),
    })
  ),
  weekdayVsWeekend: z.object({
    weekdayCount: z.number().int().min(0),
    weekendCount: z.number().int().min(0),
    weekdayPercent: z.number().min(0).max(100),
    weekendPercent: z.number().min(0).max(100),
  }),
  monthlyCommitDistribution: z.array(
    z.object({
      monthKey: z.string().min(1),
      label: z.string().min(1),
      count: z.number().int().min(0),
    })
  ),
  mostActiveWeekday: z
    .object({
      weekdayIndex: z.number().int().min(0).max(6),
      weekday: z.string().min(1),
      count: z.number().int().min(0),
    })
    .nullable(),
  mostActiveHour: z
    .object({
      hour: z.number().int().min(0).max(23),
      label: z.string().min(1),
      count: z.number().int().min(0),
    })
    .nullable(),
  peakWindow: z
    .object({
      startHour: z.number().int().min(0).max(23),
      endHour: z.number().int().min(0).max(23),
      label: z.string().min(1),
      count: z.number().int().min(0),
    })
    .nullable(),
  authoredTimestamps: z.array(z.string().min(1)),
  coverage: metricCoverageMetaSchema,
})

export const collaborationAnalyticsInsightSchema = z.object({
  pullRequestReviews: z.number().int().min(0).nullable(),
  collaboratedRepositoriesCount: z.number().int().min(0).nullable(),
  externalRepositoriesCount: z.number().int().min(0).nullable(),
  externalContributionsCount: z.number().int().min(0).nullable(),
  coverage: metricCoverageMetaSchema,
})

export const developerPersonalityInsightSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  rule: z.string().min(1),
  factualSummary: z.string().min(1),
  basedOnAccessibleCommitsOnly: z.boolean(),
  coverage: coverageSchema,
})

export const recapInsightsSchema = z.object({
  overview: contributionOverviewInsightSchema.optional(),
  pullRequests: pullRequestAnalyticsInsightSchema.optional(),
  issues: issueAnalyticsInsightSchema.optional(),
  repositories: repositoryAnalyticsInsightSchema.optional(),
  commitTime: commitTimeAnalyticsInsightSchema.optional(),
  collaboration: collaborationAnalyticsInsightSchema.optional(),
  personality: developerPersonalityInsightSchema.optional(),
})

export const sceneSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string().min(1),
    kind: z.literal("hero"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    badge: z.string().optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("metric"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    metricIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("chart"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    seriesId: z.string().min(1),
    chartType: z.enum(["bar", "line", "area"]).optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("heatmap"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    seriesId: z.string().min(1),
    metricIds: z.array(z.string().min(1)).optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("breakdown"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    items: z.array(breakdownItemSchema),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("message"),
    title: z.string().min(1),
    description: z.string().min(1),
    tone: z.enum(["neutral", "info", "warning"]).optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("summary"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    metricIds: z.array(z.string().min(1)),
  }),
])

export const recapSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  algorithmVersion: z.string().min(1),
  platform: platformIdSchema,
  profile: publicProfileSchema,
  period: periodSchema,
  coverage: coverageSchema,
  generatedAt: z.string().datetime(),
  metrics: z.array(metricSchema),
  series: z.record(z.string(), dataSeriesSchema),
  scenes: z.array(sceneSchema),
  warnings: z.array(z.string()),
  insights: recapInsightsSchema.optional(),
})

/**
 * Runtime validation helper for serialized Recap payloads.
 */
export function validateRecap(input: unknown): Recap {
  return recapSchema.parse(input)
}
