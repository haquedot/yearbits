import { z } from "zod"

export const gitHubContributionDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contributionCount: z.number().int().min(0),
})

export const gitHubContributionWeekSchema = z.object({
  contributionDays: z.array(gitHubContributionDaySchema),
})

export const gitHubContributionsCollectionSchema = z.object({
  startedAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  endedAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  totalCommitContributions: z.number().int().min(0),
  totalIssueContributions: z.number().int().min(0),
  totalPullRequestContributions: z.number().int().min(0),
  totalPullRequestReviewContributions: z.number().int().min(0),
  totalRepositoryContributions: z.number().int().min(0),
  restrictedContributionsCount: z.number().int().min(0),
  contributionCalendar: z.object({
    totalContributions: z.number().int().min(0),
    weeks: z.array(gitHubContributionWeekSchema),
  }),
})

export const gitHubUserSchema = z.object({
  login: z.string().min(1),
  name: z.string().nullable(),
  avatarUrl: z.string().url(),
  url: z.string().url(),
  createdAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  contributionsCollection: gitHubContributionsCollectionSchema,
})

export const gitHubRateLimitSchema = z.object({
  cost: z.number().int().min(0),
  remaining: z.number().int().min(0),
  resetAt: z.string().min(1),
})

export const gitHubGraphQLErrorItemSchema = z.object({
  type: z.string().optional(),
  message: z.string(),
  path: z.array(z.union([z.string(), z.number()])).optional(),
})

export const gitHubGraphQLResponseSchema = z.object({
  data: z
    .object({
      rateLimit: gitHubRateLimitSchema.nullable().optional(),
      user: gitHubUserSchema.nullable().optional(),
    })
    .nullable()
    .optional(),
  errors: z.array(gitHubGraphQLErrorItemSchema).optional(),
})

export type GitHubGraphQLResponse = z.infer<typeof gitHubGraphQLResponseSchema>

