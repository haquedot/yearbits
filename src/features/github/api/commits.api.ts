import "server-only"

import { UPSTREAM_LIMITS } from "@/config/limits"
import {
  executeGitHubGraphQL,
  mapCommonGraphQLErrors,
  type ResolvedGitHubTransportOptions,
} from "@/features/github/api/graphql-transport.server"
import {
  gitHubRepoCommitsResponseSchema,
  type GitHubRepoCommitsResponse,
} from "@/features/github/api/github-response.schema"
import { GITHUB_REPO_COMMITS_QUERY } from "@/features/github/api/queries"
import type {
  GitHubRepoCommitRaw,
  NormalizedRepositoryBucket,
} from "@/features/github/domain/github.types"

export interface CommitHistoryFetchResult {
  commits: GitHubRepoCommitRaw[]
  accessibleRepoCount: number
  scannedRepoCount: number
  inaccessibleRepoCount: number
  skippedPrivateRepoCount: number
  truncated: boolean
  error?: string
}

async function fetchRepoCommits(params: {
  owner: string
  name: string
  authorId: string
  sinceIso: string
  untilIso: string
  options: ResolvedGitHubTransportOptions
  deadlineMs: number
  remainingBudget: number
}): Promise<{
  commits: GitHubRepoCommitRaw[]
  inaccessible: boolean
  truncated: boolean
  error?: string
}> {
  const commits: GitHubRepoCommitRaw[] = []
  let cursor: string | null = null
  let truncated = false

  for (
    let page = 0;
    page < UPSTREAM_LIMITS.maxCommitPagesPerRepo;
    page += 1
  ) {
    if (Date.now() > params.deadlineMs || commits.length >= params.remainingBudget) {
      truncated = true
      break
    }

    const payload: GitHubRepoCommitsResponse = await executeGitHubGraphQL(
      {
        query: GITHUB_REPO_COMMITS_QUERY,
        variables: {
          owner: params.owner,
          name: params.name,
          authorId: params.authorId,
          since: params.sinceIso,
          until: params.untilIso,
          first: Math.min(100, params.remainingBudget - commits.length),
          after: cursor,
        },
      },
      gitHubRepoCommitsResponseSchema,
      params.options
    )

    const mappedError = mapCommonGraphQLErrors(
      payload,
      params.options.now().getTime(),
      `Repository ${params.owner}/${params.name} could not be accessed.`
    )
    if (mappedError) {
      return {
        commits,
        inaccessible: mappedError.code === "NOT_FOUND" || mappedError.code === "ACCESS_DENIED",
        truncated: true,
        error: mappedError.message,
      }
    }

    const repo = payload.data?.repository
    if (!repo || repo.isPrivate) {
      return {
        commits,
        inaccessible: true,
        truncated: false,
      }
    }

    const history = repo.defaultBranchRef?.target?.history
    if (repo.isEmpty || !history) {
      return {
        commits,
        inaccessible: false,
        truncated: false,
      }
    }

    for (const node of history.nodes ?? []) {
      if (node) {
        commits.push({
          ...node,
          repoNameWithOwner: repo.nameWithOwner,
          repoIsPrivate: Boolean(repo.isPrivate),
        })
      }
    }

    if (!history.pageInfo.hasNextPage || !history.pageInfo.endCursor) {
      break
    }

    cursor = history.pageInfo.endCursor
    if (page === UPSTREAM_LIMITS.maxCommitPagesPerRepo - 1) {
      truncated = true
    }
  }

  return {
    commits,
    inaccessible: false,
    truncated,
  }
}

/**
 * Retrieves bounded accessible public repository commit history for author timestamp analytics.
 * Respects per-repo accessibility, private repository exclusion, concurrency limits, and global commit budget.
 */
export async function fetchCommitHistoryEnrichment(params: {
  authorId: string | undefined
  repositories: readonly NormalizedRepositoryBucket[]
  fromIso: string
  toInclusiveIso: string
  options: ResolvedGitHubTransportOptions
  deadlineMs: number
}): Promise<CommitHistoryFetchResult> {
  if (!params.authorId) {
    return {
      commits: [],
      accessibleRepoCount: 0,
      scannedRepoCount: 0,
      inaccessibleRepoCount: 0,
      skippedPrivateRepoCount: 0,
      truncated: false,
      error: "GitHub user node ID was unavailable for commit history scanning.",
    }
  }

  const commitRepos = params.repositories
    .filter((repo) => repo.commitContributions > 0)
    .sort((a, b) => b.commitContributions - a.commitContributions)

  const skippedPrivateRepoCount = commitRepos.filter(
    (repo) => repo.visibility === "private"
  ).length

  const publicCommitRepos = commitRepos
    .filter((repo) => repo.visibility === "public")
    .slice(0, UPSTREAM_LIMITS.maxRepositoriesSample)

  const allPublicCommitRepoCount = commitRepos.filter(
    (repo) => repo.visibility === "public"
  ).length

  let truncated = allPublicCommitRepoCount > publicCommitRepos.length
  const allCommits: GitHubRepoCommitRaw[] = []
  let accessibleRepoCount = 0
  let scannedRepoCount = 0
  let inaccessibleRepoCount = 0
  const errors: string[] = []

  const concurrency = UPSTREAM_LIMITS.enrichmentConcurrency
  for (let i = 0; i < publicCommitRepos.length; i += concurrency) {
    if (
      Date.now() > params.deadlineMs ||
      allCommits.length >= UPSTREAM_LIMITS.maxCommitSamples
    ) {
      truncated = true
      break
    }

    const batch = publicCommitRepos.slice(i, i + concurrency)
    const remainingBudget = Math.max(
      1,
      UPSTREAM_LIMITS.maxCommitSamples - allCommits.length
    )
    const perRepoBudget = Math.max(10, Math.ceil(remainingBudget / batch.length))

    const results = await Promise.all(
      batch.map(async (repo) => {
        try {
          return await fetchRepoCommits({
            owner: repo.owner,
            name: repo.name,
            authorId: params.authorId as string,
            sinceIso: params.fromIso,
            untilIso: params.toInclusiveIso,
            options: params.options,
            deadlineMs: params.deadlineMs,
            remainingBudget: perRepoBudget,
          })
        } catch (error) {
          return {
            commits: [] as GitHubRepoCommitRaw[],
            inaccessible: true,
            truncated: true,
            error:
              error instanceof Error
                ? error.message
                : "Repository commit scan failed.",
          }
        }
      })
    )

    for (const res of results) {
      scannedRepoCount += 1
      if (res.inaccessible) {
        inaccessibleRepoCount += 1
      } else {
        accessibleRepoCount += 1
      }
      if (res.truncated) {
        truncated = true
      }
      if (res.error) {
        errors.push(res.error)
      }
      for (const c of res.commits) {
        if (allCommits.length < UPSTREAM_LIMITS.maxCommitSamples) {
          allCommits.push(c)
        } else {
          truncated = true
          break
        }
      }
    }
  }

  return {
    commits: allCommits,
    accessibleRepoCount,
    scannedRepoCount,
    inaccessibleRepoCount,
    skippedPrivateRepoCount,
    truncated,
    ...(errors.length > 0 ? { error: errors[0] } : {}),
  }
}

