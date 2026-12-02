import "server-only"

import { UPSTREAM_LIMITS } from "@/config/limits"
import { fetchCommitHistoryEnrichment } from "@/features/github/api/commits.api"
import {
  executeGitHubGraphQL,
  mapCommonGraphQLErrors,
  resolveTransportOptions,
  type GitHubClientOptions,
} from "@/features/github/api/graphql-transport.server"
import { gitHubGraphQLResponseSchema } from "@/features/github/api/github-response.schema"
import { fetchIssueEnrichment } from "@/features/github/api/issues.api"
import { fetchPullRequestEnrichment } from "@/features/github/api/pull-requests.api"
import { GITHUB_WRAPPED_QUERY } from "@/features/github/api/queries"
import { aggregateContributionRepositories } from "@/features/github/api/repositories.api"
import type {
  GitHubContributionsCollectionRaw,
  GitHubRawResult,
} from "@/features/github/domain/github.types"
import type { RecapRequest } from "@/features/wrapped"
import { toInclusiveUtcTimestamp } from "@/lib/dates"
import { AppError } from "@/lib/errors"
import { getServerEnv } from "@/lib/server/env"

export type { GitHubClientOptions } from "@/features/github/api/graphql-transport.server"

/**
 * Fetches GitHub profile, annual contribution calendar, repository leaderboards,
 * cohort pull request/issue search data, and bounded accessible public commit timestamps.
 */
export async function fetchGitHubAnnualData(
  request: RecapRequest,
  clientOptions: GitHubClientOptions = {}
): Promise<GitHubRawResult> {
  const token = clientOptions.token ?? getServerEnv().GITHUB_TOKEN
  if (!token) {
    throw new AppError({
      code: "UPSTREAM_UNAVAILABLE",
      message: "GitHub API access is not configured on this server.",
      retryable: false,
    })
  }

  const resolvedOptions = resolveTransportOptions(token, clientOptions)

  const from = request.period.start
  const to = toInclusiveUtcTimestamp(
    request.period.isYearToDate
      ? request.period.asOf
      : request.period.endExclusive
  )

  const primaryPayload = await executeGitHubGraphQL(
    {
      query: GITHUB_WRAPPED_QUERY,
      variables: {
        login: request.username,
        from,
        to,
      },
    },
    gitHubGraphQLResponseSchema,
    resolvedOptions
  )

  const primaryMappedError = mapCommonGraphQLErrors(
    primaryPayload,
    resolvedOptions.now().getTime(),
    `GitHub user "${request.username}" could not be found.`
  )
  if (primaryMappedError) {
    throw primaryMappedError
  }

  if (
    primaryPayload.errors &&
    primaryPayload.errors.length > 0 &&
    !primaryPayload.data?.user
  ) {
    throw new AppError({
      code: "UPSTREAM_ERROR",
      message: "GitHub returned an unexpected error for this request.",
      retryable: true,
    })
  }

  const user = primaryPayload.data?.user
  if (!user) {
    throw new AppError({
      code: "NOT_FOUND",
      message: `GitHub user "${request.username}" could not be found.`,
      retryable: false,
    })
  }

  const collections: GitHubContributionsCollectionRaw[] = [
    user.contributionsCollection,
  ]

  const isPreAccount =
    Date.parse(user.createdAt) >= Date.parse(request.period.endExclusive)
  const shouldEnrich =
    clientOptions.includeExtendedAnalytics !== false && !isPreAccount

  if (!shouldEnrich) {
    return {
      user,
      collections,
      rateLimit: primaryPayload.data?.rateLimit ?? null,
      fetchedAt: resolvedOptions.now().toISOString(),
      privateScopeAuthorized: Boolean(clientOptions.privateScopeAuthorized),
    }
  }

  const enrichmentDeadlineMs =
    Date.now() + UPSTREAM_LIMITS.enrichmentDeadlineMs
  const repos = aggregateContributionRepositories(collections, user.login)

  const [prEnrichment, issueEnrichment, commitEnrichment] = await Promise.all([
    fetchPullRequestEnrichment({
      login: user.login,
      fromIso: from,
      toInclusiveIso: to,
      options: resolvedOptions,
      deadlineMs: enrichmentDeadlineMs,
    }),
    fetchIssueEnrichment({
      login: user.login,
      fromIso: from,
      toInclusiveIso: to,
      options: resolvedOptions,
      deadlineMs: enrichmentDeadlineMs,
    }),
    fetchCommitHistoryEnrichment({
      authorId: user.id,
      repositories: repos,
      fromIso: from,
      toInclusiveIso: to,
      options: resolvedOptions,
      deadlineMs: enrichmentDeadlineMs,
    }),
  ])

  return {
    user,
    collections,
    rateLimit: primaryPayload.data?.rateLimit ?? null,
    fetchedAt: resolvedOptions.now().toISOString(),
    privateScopeAuthorized: Boolean(clientOptions.privateScopeAuthorized),
    enrichment: {
      pullRequestsOpened: prEnrichment.pullRequestsOpened,
      pullRequestsMerged: prEnrichment.pullRequestsMerged,
      prSearchTruncated: prEnrichment.truncated,
      ...(prEnrichment.error
        ? { prSearchPartialError: prEnrichment.error }
        : {}),
      prSearchAttempted: true,
      issuesOpened: issueEnrichment.issuesOpened,
      issuesClosed: issueEnrichment.issuesClosed,
      issuesInvolvedClosed: issueEnrichment.issuesInvolvedClosed,
      issueSearchTruncated: issueEnrichment.truncated,
      ...(issueEnrichment.error
        ? { issueSearchPartialError: issueEnrichment.error }
        : {}),
      issueSearchAttempted: true,
      commits: commitEnrichment.commits,
      commitScanAttempted: Boolean(user.id),
      accessibleRepoCount: commitEnrichment.accessibleRepoCount,
      scannedRepoCount: commitEnrichment.scannedRepoCount,
      inaccessibleRepoCount: commitEnrichment.inaccessibleRepoCount,
      skippedPrivateRepoCount: commitEnrichment.skippedPrivateRepoCount,
      commitHistoryTruncated: commitEnrichment.truncated,
      ...(commitEnrichment.error
        ? { commitHistoryError: commitEnrichment.error }
        : {}),
    },
  }
}
