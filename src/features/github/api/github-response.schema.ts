import { z } from "zod"

export const gitHubContributionDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contributionCount: z.number().int().min(0),
})

export const gitHubContributionWeekSchema = z.object({
  contributionDays: z.array(gitHubContributionDaySchema),
})

export const gitHubRepoMetadataSchema = z.object({
  name: z.string().min(1),
  nameWithOwner: z.string().min(1),
  url: z.string().url(),
  description: z.string().nullable().optional(),
  isPrivate: z.boolean().optional(),
  owner: z
    .object({
      login: z.string().min(1),
    })
    .optional(),
  primaryLanguage: z
    .object({
      name: z.string().min(1),
    })
    .nullable()
    .optional(),
})

export const gitHubRepoContributionBucketSchema = z.object({
  contributions: z.object({
    totalCount: z.number().int().min(0),
  }),
  repository: gitHubRepoMetadataSchema,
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
  commitContributionsByRepository: z
    .array(gitHubRepoContributionBucketSchema)
    .optional(),
  pullRequestContributionsByRepository: z
    .array(gitHubRepoContributionBucketSchema)
    .optional(),
  issueContributionsByRepository: z
    .array(gitHubRepoContributionBucketSchema)
    .optional(),
  pullRequestReviewContributionsByRepository: z
    .array(gitHubRepoContributionBucketSchema)
    .optional(),
})

export const gitHubUserSchema = z.object({
  id: z.string().min(1).optional(),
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

export const gitHubTimelineEventSchema = z.object({
  __typename: z.string().optional(),
  createdAt: z.string().min(1).optional(),
  stateReason: z.string().nullable().optional(),
  actor: z
    .object({
      login: z.string().min(1),
    })
    .nullable()
    .optional(),
})

const nullableTimelineNodeSchema = gitHubTimelineEventSchema.nullable()

export const gitHubPullRequestNodeSchema = z.object({
  __typename: z.string().optional(),
  id: z.string().min(1),
  number: z.number().int().min(1),
  createdAt: z.string().min(1),
  closedAt: z.string().nullable(),
  mergedAt: z.string().nullable(),
  merged: z.boolean(),
  state: z.enum(["OPEN", "CLOSED", "MERGED"]).or(z.string().min(1)),
  repository: gitHubRepoMetadataSchema,
  timelineItems: z
    .object({
      pageInfo: z
        .object({
          hasPreviousPage: z.boolean(),
        })
        .optional(),
      nodes: z.array(nullableTimelineNodeSchema).nullable().optional(),
    })
    .optional(),
})

export const gitHubIssueNodeSchema = z.object({
  __typename: z.string().optional(),
  id: z.string().min(1),
  number: z.number().int().min(1),
  createdAt: z.string().min(1),
  closedAt: z.string().nullable(),
  state: z.enum(["OPEN", "CLOSED"]).or(z.string().min(1)),
  stateReason: z.string().nullable().optional(),
  repository: gitHubRepoMetadataSchema,
  timelineItems: z
    .object({
      pageInfo: z
        .object({
          hasPreviousPage: z.boolean(),
        })
        .optional(),
      nodes: z.array(nullableTimelineNodeSchema).nullable().optional(),
    })
    .optional(),
})

export const gitHubPrSearchResponseSchema = z.object({
  data: z
    .object({
      rateLimit: gitHubRateLimitSchema.nullable().optional(),
      search: z
        .object({
          issueCount: z.number().int().min(0),
          pageInfo: z.object({
            hasNextPage: z.boolean(),
            endCursor: z.string().nullable().optional(),
          }),
          nodes: z.array(gitHubPullRequestNodeSchema.nullable()).nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  errors: z.array(gitHubGraphQLErrorItemSchema).optional(),
})

export const gitHubIssueSearchResponseSchema = z.object({
  data: z
    .object({
      rateLimit: gitHubRateLimitSchema.nullable().optional(),
      search: z
        .object({
          issueCount: z.number().int().min(0),
          pageInfo: z.object({
            hasNextPage: z.boolean(),
            endCursor: z.string().nullable().optional(),
          }),
          nodes: z.array(gitHubIssueNodeSchema.nullable()).nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  errors: z.array(gitHubGraphQLErrorItemSchema).optional(),
})

export const gitHubCommitNodeSchema = z.object({
  oid: z.string().min(1),
  authoredDate: z.string().nullable().optional(),
  committedDate: z.string().nullable().optional(),
  author: z
    .object({
      date: z.string().nullable().optional(),
      user: z
        .object({
          login: z.string().min(1),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
})

export const gitHubRepoCommitsResponseSchema = z.object({
  data: z
    .object({
      rateLimit: gitHubRateLimitSchema.nullable().optional(),
      repository: z
        .object({
          nameWithOwner: z.string().min(1),
          isPrivate: z.boolean().optional(),
          isEmpty: z.boolean().optional(),
          defaultBranchRef: z
            .object({
              name: z.string().min(1),
              target: z
                .object({
                  __typename: z.string().optional(),
                  history: z
                    .object({
                      totalCount: z.number().int().min(0),
                      pageInfo: z.object({
                        hasNextPage: z.boolean(),
                        endCursor: z.string().nullable().optional(),
                      }),
                      nodes: z.array(gitHubCommitNodeSchema.nullable()).nullable().optional(),
                    })
                    .optional(),
                })
                .nullable()
                .optional(),
            })
            .nullable()
            .optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  errors: z.array(gitHubGraphQLErrorItemSchema).optional(),
})

export type GitHubGraphQLResponse = z.infer<typeof gitHubGraphQLResponseSchema>
export type GitHubPrSearchResponse = z.infer<typeof gitHubPrSearchResponseSchema>
export type GitHubIssueSearchResponse = z.infer<
  typeof gitHubIssueSearchResponseSchema
>
export type GitHubRepoCommitsResponse = z.infer<
  typeof gitHubRepoCommitsResponseSchema
>
