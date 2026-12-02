import "server-only"

import { type ZodType } from "zod"

import { UPSTREAM_LIMITS } from "@/config/limits"
import {
  executeGitHubGraphQL,
  mapCommonGraphQLErrors,
  type GraphQLErrorAwarePayload,
  type ResolvedGitHubTransportOptions,
} from "@/features/github/api/graphql-transport.server"
import {
  gitHubPrSearchResponseSchema,
  type GitHubPrSearchResponse,
} from "@/features/github/api/github-response.schema"
import { GITHUB_PR_SEARCH_QUERY } from "@/features/github/api/queries"
import type { GitHubPullRequestRaw } from "@/features/github/domain/github.types"

export interface PaginatedSearchResult<TNode> {
  items: TNode[]
  totalReported: number
  truncated: boolean
  error?: string
}

/**
 * Shared bounded cursor-paginated GraphQL search helper.
 */
export async function runPaginatedGraphQLSearch<
  TNode,
  TResponse extends GraphQLErrorAwarePayload & {
    data?: {
      search?: {
        issueCount: number
        pageInfo: {
          hasNextPage: boolean
          endCursor?: string | null
        }
        nodes?: Array<TNode | null> | null
      } | null
    } | null
  },
>(params: {
  query: string
  searchQueryString: string
  schema: ZodType<TResponse>
  options: ResolvedGitHubTransportOptions
  deadlineMs: number
  maxPages?: number
  perPage?: number
}): Promise<PaginatedSearchResult<TNode>> {
  const maxPages = params.maxPages ?? UPSTREAM_LIMITS.maxSearchPages
  const perPage = params.perPage ?? UPSTREAM_LIMITS.maxSearchPerPage
  const items: TNode[] = []
  let cursor: string | null = null
  let totalReported = 0
  let truncated = false

  try {
    for (let page = 0; page < maxPages; page += 1) {
      if (Date.now() > params.deadlineMs) {
        truncated = true
        break
      }

      const payload: TResponse = await executeGitHubGraphQL<TResponse>(
        {
          query: params.query,
          variables: {
            query: params.searchQueryString,
            first: perPage,
            after: cursor,
          },
        },
        params.schema,
        params.options
      )

      const mappedError = mapCommonGraphQLErrors(
        payload,
        params.options.now().getTime(),
        "GitHub search target could not be resolved."
      )
      if (mappedError) {
        return {
          items,
          totalReported,
          truncated: true,
          error: mappedError.message,
        }
      }

      const searchData = payload.data?.search
      if (!searchData) {
        break
      }

      totalReported = searchData.issueCount
      for (const node of searchData.nodes ?? []) {
        if (node) {
          items.push(node)
        }
      }

      if (!searchData.pageInfo.hasNextPage || !searchData.pageInfo.endCursor) {
        break
      }

      cursor = searchData.pageInfo.endCursor
      if (page === maxPages - 1) {
        truncated = true
      }
    }

    if (totalReported > 1000 || totalReported > items.length) {
      if (totalReported > maxPages * perPage || totalReported > 1000) {
        truncated = true
      }
    }

    return {
      items,
      totalReported,
      truncated,
    }
  } catch (error) {
    return {
      items,
      totalReported,
      truncated: true,
      error:
        error instanceof Error
          ? error.message
          : "Search enrichment was partially unavailable.",
    }
  }
}

export interface PullRequestSearchFetchResult {
  pullRequestsOpened: GitHubPullRequestRaw[]
  pullRequestsMerged: GitHubPullRequestRaw[]
  truncated: boolean
  error?: string
}

function formatSearchTimestamp(iso: string): string {
  return iso.replace(/\.\d{3}Z$/, "Z")
}

/**
 * Fetches authored pull requests opened during the period AND authored pull requests
 * merged during the period (capturing prior-year PRs merged this year separately from opened cohort).
 */
export async function fetchPullRequestEnrichment(params: {
  login: string
  fromIso: string
  toInclusiveIso: string
  options: ResolvedGitHubTransportOptions
  deadlineMs: number
}): Promise<PullRequestSearchFetchResult> {
  const safeLogin = params.login.replace(/[^a-zA-Z0-9-]/g, "")
  if (!safeLogin) {
    return {
      pullRequestsOpened: [],
      pullRequestsMerged: [],
      truncated: false,
      error: "Invalid GitHub login for pull request search.",
    }
  }

  const range = `${formatSearchTimestamp(params.fromIso)}..${formatSearchTimestamp(params.toInclusiveIso)}`

  const [openedResult, mergedResult] = await Promise.all([
    runPaginatedGraphQLSearch<GitHubPullRequestRaw, GitHubPrSearchResponse>({
      query: GITHUB_PR_SEARCH_QUERY,
      searchQueryString: `is:pr author:${safeLogin} created:${range}`,
      schema: gitHubPrSearchResponseSchema,
      options: params.options,
      deadlineMs: params.deadlineMs,
    }),
    runPaginatedGraphQLSearch<GitHubPullRequestRaw, GitHubPrSearchResponse>({
      query: GITHUB_PR_SEARCH_QUERY,
      searchQueryString: `is:pr author:${safeLogin} is:merged merged:${range}`,
      schema: gitHubPrSearchResponseSchema,
      options: params.options,
      deadlineMs: params.deadlineMs,
    }),
  ])

  const errors = [openedResult.error, mergedResult.error].filter(
    (msg): msg is string => Boolean(msg)
  )

  return {
    pullRequestsOpened: openedResult.items,
    pullRequestsMerged: mergedResult.items,
    truncated: openedResult.truncated || mergedResult.truncated,
    ...(errors.length > 0 ? { error: errors.join(" ") } : {}),
  }
}

