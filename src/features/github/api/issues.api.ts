import "server-only"

import type { ResolvedGitHubTransportOptions } from "@/features/github/api/graphql-transport.server"
import {
  gitHubIssueSearchResponseSchema,
  type GitHubIssueSearchResponse,
} from "@/features/github/api/github-response.schema"
import { runPaginatedGraphQLSearch } from "@/features/github/api/pull-requests.api"
import { GITHUB_ISSUE_SEARCH_QUERY } from "@/features/github/api/queries"
import type { GitHubIssueRaw } from "@/features/github/domain/github.types"

export interface IssueSearchFetchResult {
  issuesOpened: GitHubIssueRaw[]
  issuesClosed: GitHubIssueRaw[]
  issuesInvolvedClosed: GitHubIssueRaw[]
  truncated: boolean
  error?: string
}

function formatSearchTimestamp(iso: string): string {
  return iso.replace(/\.\d{3}Z$/, "Z")
}

/**
 * Fetches issues authored during the year, authored issues closed during the year,
 * and closed issues involving the user (to inspect verified ClosedEvent actors).
 */
export async function fetchIssueEnrichment(params: {
  login: string
  fromIso: string
  toInclusiveIso: string
  options: ResolvedGitHubTransportOptions
  deadlineMs: number
}): Promise<IssueSearchFetchResult> {
  const safeLogin = params.login.replace(/[^a-zA-Z0-9-]/g, "")
  if (!safeLogin) {
    return {
      issuesOpened: [],
      issuesClosed: [],
      issuesInvolvedClosed: [],
      truncated: false,
      error: "Invalid GitHub login for issue search.",
    }
  }

  const range = `${formatSearchTimestamp(params.fromIso)}..${formatSearchTimestamp(params.toInclusiveIso)}`

  const [openedRes, authoredClosedRes, involvedClosedRes] = await Promise.all([
    runPaginatedGraphQLSearch<GitHubIssueRaw, GitHubIssueSearchResponse>({
      query: GITHUB_ISSUE_SEARCH_QUERY,
      searchQueryString: `is:issue author:${safeLogin} created:${range}`,
      schema: gitHubIssueSearchResponseSchema,
      options: params.options,
      deadlineMs: params.deadlineMs,
    }),
    runPaginatedGraphQLSearch<GitHubIssueRaw, GitHubIssueSearchResponse>({
      query: GITHUB_ISSUE_SEARCH_QUERY,
      searchQueryString: `is:issue author:${safeLogin} closed:${range}`,
      schema: gitHubIssueSearchResponseSchema,
      options: params.options,
      deadlineMs: params.deadlineMs,
    }),
    runPaginatedGraphQLSearch<GitHubIssueRaw, GitHubIssueSearchResponse>({
      query: GITHUB_ISSUE_SEARCH_QUERY,
      searchQueryString: `is:issue involves:${safeLogin} closed:${range}`,
      schema: gitHubIssueSearchResponseSchema,
      options: params.options,
      deadlineMs: params.deadlineMs,
      maxPages: 3,
    }),
  ])

  const errors = [
    openedRes.error,
    authoredClosedRes.error,
    involvedClosedRes.error,
  ].filter((msg): msg is string => Boolean(msg))

  return {
    issuesOpened: openedRes.items,
    issuesClosed: authoredClosedRes.items,
    issuesInvolvedClosed: involvedClosedRes.items,
    truncated:
      openedRes.truncated ||
      authoredClosedRes.truncated ||
      involvedClosedRes.truncated,
    ...(errors.length > 0 ? { error: errors.join(" ") } : {}),
  }
}

