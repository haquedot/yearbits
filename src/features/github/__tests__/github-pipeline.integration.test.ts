// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import { fetchGitHubAnnualData } from "@/features/github/api/github-client.server"
import { createGitHubProvider } from "@/features/github/server/github.provider"
import { createProviderRegistry } from "@/features/wrapped/registry/providers.server"
import { purgeRecapCache } from "@/features/wrapped/server/cache-recap"
import { generateRecapWithMeta } from "@/features/wrapped/server/generate-recap"
import { AppError } from "@/lib/errors"
import { MemoryCacheStore } from "@/lib/server/cache"
import { createStructuredLogger } from "@/lib/server/logger"
import { buildUtcYearPeriod } from "@/lib/dates"

function buildValidGraphQLPayload(login = "OctoCat") {
  return {
    data: {
      rateLimit: { cost: 1, remaining: 4990, resetAt: "2026-12-01T23:00:00Z" },
      user: {
        login,
        name: "Octo Cat",
        avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
        url: `https://github.com/${login}`,
        createdAt: "2020-01-01T00:00:00.000Z",
        contributionsCollection: {
          startedAt: "2025-01-01T00:00:00.000Z",
          endedAt: "2025-12-31T23:59:59.999Z",
          totalCommitContributions: 12,
          totalIssueContributions: 2,
          totalPullRequestContributions: 3,
          totalPullRequestReviewContributions: 1,
          totalRepositoryContributions: 1,
          restrictedContributionsCount: 0,
          contributionCalendar: {
            totalContributions: 12,
            weeks: [
              {
                contributionDays: [
                  { date: "2025-01-01", contributionCount: 7 },
                  { date: "2025-01-02", contributionCount: 5 },
                ],
              },
            ],
          },
        },
      },
    },
  }
}

describe("GitHub client, cache, concurrency, rate limiting, and logging integration", () => {
  it("maps GraphQL HTTP 200 NOT_FOUND, RATE_LIMITED, malformed JSON, 429, and timeout safely", async () => {
    const request = {
      platform: "github" as const,
      username: "missing-user",
      period: buildUtcYearPeriod(2025, new Date("2026-02-01T00:00:00.000Z")),
      visibility: "public" as const,
    }

    // GraphQL 200 with NOT_FOUND error
    await expect(
      fetchGitHubAnnualData(request, {
        token: "test-token",
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              data: { user: null },
              errors: [{ type: "NOT_FOUND", message: "Could not resolve to a User" }],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          ),
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 })

    // HTTP 429 with Retry-After (must not retry)
    const fetch429 = vi.fn(
      async () =>
        new Response("rate limited", {
          status: 429,
          headers: { "Retry-After": "45" },
        })
    )
    await expect(
      fetchGitHubAnnualData(request, {
        token: "test-token",
        fetchFn: fetch429,
        maxRetries: 2,
      })
    ).rejects.toMatchObject({
      code: "PROVIDER_RATE_LIMITED",
      status: 429,
      retryAfterSeconds: 45,
    })
    expect(fetch429).toHaveBeenCalledTimes(1)

    // Malformed payload -> 502 UPSTREAM_ERROR
    await expect(
      fetchGitHubAnnualData(request, {
        token: "test-token",
        fetchFn: async () => new Response("{bad json", { status: 200 }),
        maxRetries: 0,
      })
    ).rejects.toMatchObject({ code: "UPSTREAM_ERROR", status: 502 })

    // Timeout (AbortError) -> 504 TIMEOUT
    await expect(
      fetchGitHubAnnualData(request, {
        token: "test-token",
        fetchFn: async () => {
          const err = new Error("Aborted")
          err.name = "AbortError"
          throw err
        },
        maxRetries: 0,
      })
    ).rejects.toMatchObject({ code: "TIMEOUT", status: 504 })

    // Missing token -> safe 503
    await expect(
      fetchGitHubAnnualData(request, { token: "" })
    ).rejects.toMatchObject({ code: "UPSTREAM_UNAVAILABLE", status: 503 })
  })

  it("coalesces concurrent misses, caches hits, serves stale on transient outage, and redacts logs", async () => {
    let clockMs = Date.parse("2026-02-01T00:00:00.000Z")
    const store = new MemoryCacheStore(() => clockMs)
    const logs: string[] = []
    const logger = createStructuredLogger((_level, payload) => {
      logs.push(payload)
    })

    let fetchCount = 0
    let primaryQueryCount = 0
    let shouldFailUpstream = false

    const provider = createGitHubProvider({
      token: "ghp_super_secret_should_never_appear_in_logs",
      fetchFn: async (_input, init) => {
        fetchCount += 1
        const bodyText = typeof init?.body === "string" ? init.body : ""
        if (bodyText.includes("query GithubWrapped")) {
          primaryQueryCount += 1
        }
        await new Promise((r) => setTimeout(r, 25))
        if (shouldFailUpstream) {
          return new Response("upstream down", { status: 503 })
        }
        if (bodyText.includes("query GithubWrapped")) {
          return new Response(JSON.stringify(buildValidGraphQLPayload("OctoCat")), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        }
        return new Response(
          JSON.stringify({
            data: {
              rateLimit: { cost: 1, remaining: 4989, resetAt: "2026-12-01T23:00:00Z" },
              search: {
                issueCount: 0,
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [],
              },
            },
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        )
      },
      maxRetries: 0,
    })

    const registry = createProviderRegistry().register(provider)

    // Concurrent identical requests coalesce into a single upstream pipeline execution
    const [r1, r2] = await Promise.all([
      generateRecapWithMeta(
        { platform: "github", username: "OctoCat", year: 2025 },
        {
          registry,
          cacheStore: store,
          now: () => new Date(clockMs),
          logger,
        }
      ),
      generateRecapWithMeta(
        { platform: "github", username: "octocat", year: 2025 },
        {
          registry,
          cacheStore: store,
          now: () => new Date(clockMs),
          logger,
        }
      ),
    ])

    expect(primaryQueryCount).toBe(1)
    const fetchCountAfterFirstFlight = fetchCount
    expect(r1.recap.profile.username).toBe("OctoCat")
    expect(r2.recap.profile.username).toBe("OctoCat")

    // Subsequent call hits cache without upstream call
    const r3 = await generateRecapWithMeta(
      { platform: "github", username: "OCTOCAT", year: 2025 },
      {
        registry,
        cacheStore: store,
        now: () => new Date(clockMs),
        logger,
      }
    )
    expect(r3.cacheStatus).toBe("hit")
    expect(fetchCount).toBe(fetchCountAfterFirstFlight)

    // Advance past soft TTL (86400s for historical) but inside 2x retention; simulate upstream 503 -> stale fallback
    clockMs += 90_000 * 1000
    shouldFailUpstream = true
    const r4 = await generateRecapWithMeta(
      { platform: "github", username: "octocat", year: 2025 },
      {
        registry,
        cacheStore: store,
        now: () => new Date(clockMs),
        logger,
      }
    )
    expect(r4.cacheStatus).toBe("stale")
    expect(
      r4.recap.warnings.some((w) => w.includes("Showing cached recap"))
    ).toBe(true)

    // Purge cache cleanly
    await purgeRecapCache("github", "octocat", 2025, { store })
    await expect(
      generateRecapWithMeta(
        { platform: "github", username: "octocat", year: 2025 },
        {
          registry,
          cacheStore: store,
          now: () => new Date(clockMs),
          logger,
        }
      )
    ).rejects.toBeInstanceOf(AppError)

    // No secret token in any logged payload or serialized recap
    const joinedLogs = logs.join("\n")
    expect(joinedLogs).not.toContain("ghp_super_secret")
    expect(JSON.stringify(r1.recap)).not.toContain("ghp_super_secret")
  })

  it("caches negative 404 responses and enforces per-client rate limits", async () => {
    const store = new MemoryCacheStore()
    let calls = 0

    const provider = createGitHubProvider({
      token: "test-token",
      fetchFn: async () => {
        calls += 1
        return new Response(JSON.stringify({ data: { user: null } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      },
      maxRetries: 0,
    })
    const registry = createProviderRegistry().register(provider)

    await expect(
      generateRecapWithMeta(
        { platform: "github", username: "nobody-here-999", year: 2025 },
        { registry, cacheStore: store, enforceRateLimit: true, clientKey: "1.2.3.4" }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" })

    // Second request hits negative cache without calling upstream
    await expect(
      generateRecapWithMeta(
        { platform: "github", username: "nobody-here-999", year: 2025 },
        { registry, cacheStore: store, enforceRateLimit: true, clientKey: "1.2.3.4" }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
    expect(calls).toBe(1)

    // Exhaust remaining client rate limit (default 10 generation misses/min; 1 consumed above, cached negative hit skipped)
    for (let i = 0; i < 9; i += 1) {
      await expect(
        generateRecapWithMeta(
          { platform: "github", username: `u-${i}`, year: 2025 },
          { registry, cacheStore: store, enforceRateLimit: true, clientKey: "1.2.3.4" }
        )
      ).rejects.toMatchObject({ code: "NOT_FOUND" })
    }

    await expect(
      generateRecapWithMeta(
        { platform: "github", username: "u-over", year: 2025 },
        { registry, cacheStore: store, enforceRateLimit: true, clientKey: "1.2.3.4" }
      )
    ).rejects.toMatchObject({ code: "RATE_LIMITED", status: 429 })
  })

  it("paginates PR/issue/commit enrichment and degrades gracefully on secondary rate limits or inaccessible repos", async () => {
    const store = new MemoryCacheStore()
    let prPageCalls = 0

    const provider = createGitHubProvider({
      token: "test-token",
      maxRetries: 0,
      fetchFn: async (_input, init) => {
        const parsedBody = JSON.parse(String(init?.body ?? "{}")) as {
          query?: string
          variables?: { query?: string; after?: string | null; name?: string }
        }
        const query = parsedBody.query ?? ""

        if (query.includes("query GithubWrapped")) {
          const base = buildValidGraphQLPayload("OctoCat")
          const user = base.data.user
          return new Response(
            JSON.stringify({
              data: {
                rateLimit: base.data.rateLimit,
                user: {
                  ...user,
                  id: "U_kgDOA00001",
                  contributionsCollection: {
                    ...user.contributionsCollection,
                    commitContributionsByRepository: [
                      {
                        contributions: { totalCount: 3 },
                        repository: {
                          name: "hello-world",
                          nameWithOwner: "octocat/hello-world",
                          url: "https://github.com/octocat/hello-world",
                          description: "Demo repo",
                          isPrivate: false,
                          owner: { login: "octocat" },
                          primaryLanguage: { name: "TypeScript" },
                        },
                      },
                      {
                        contributions: { totalCount: 2 },
                        repository: {
                          name: "deleted-repo",
                          nameWithOwner: "org/deleted-repo",
                          url: "https://github.com/org/deleted-repo",
                          description: null,
                          isPrivate: false,
                          owner: { login: "org" },
                          primaryLanguage: { name: "Go" },
                        },
                      },
                    ],
                  },
                },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        }

        if (query.includes("query GithubPullRequestSearch")) {
          const q = parsedBody.variables?.query ?? ""
          if (q.includes("created:")) {
            prPageCalls += 1
            const after = parsedBody.variables?.after ?? null
            if (!after) {
              return new Response(
                JSON.stringify({
                  data: {
                    search: {
                      issueCount: 2,
                      pageInfo: { hasNextPage: true, endCursor: "cursor-1" },
                      nodes: [
                        {
                          id: "PR_1",
                          number: 1,
                          createdAt: "2025-02-01T10:00:00Z",
                          closedAt: "2025-02-02T10:00:00Z",
                          mergedAt: "2025-02-02T10:00:00Z",
                          merged: true,
                          state: "MERGED",
                          repository: {
                            name: "hello-world",
                            nameWithOwner: "octocat/hello-world",
                            url: "https://github.com/octocat/hello-world",
                            owner: { login: "octocat" },
                            primaryLanguage: { name: "TypeScript" },
                          },
                        },
                      ],
                    },
                  },
                }),
                { status: 200, headers: { "Content-Type": "application/json" } }
              )
            }
            return new Response(
              JSON.stringify({
                data: {
                  search: {
                    issueCount: 2,
                    pageInfo: { hasNextPage: false, endCursor: null },
                    nodes: [
                      {
                        id: "PR_2",
                        number: 2,
                        createdAt: "2025-03-01T10:00:00Z",
                        closedAt: "2025-03-03T10:00:00Z",
                        mergedAt: null,
                        merged: false,
                        state: "CLOSED",
                        repository: {
                          name: "hello-world",
                          nameWithOwner: "octocat/hello-world",
                          url: "https://github.com/octocat/hello-world",
                          owner: { login: "octocat" },
                          primaryLanguage: { name: "TypeScript" },
                        },
                      },
                    ],
                  },
                },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            )
          }
          // Merged search returns 429 rate limited -> should degrade PR coverage to partial while keeping core & page data
          return new Response("secondary limit", {
            status: 429,
            headers: { "Retry-After": "10" },
          })
        }

        if (query.includes("query GithubIssueSearch")) {
          return new Response(
            JSON.stringify({
              data: {
                search: {
                  issueCount: 0,
                  pageInfo: { hasNextPage: false, endCursor: null },
                  nodes: [],
                },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        }

        if (query.includes("query GithubRepoCommits")) {
          if (parsedBody.variables?.name === "deleted-repo") {
            // Inaccessible / deleted repo returns null repository node
            return new Response(
              JSON.stringify({ data: { repository: null } }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            )
          }
          return new Response(
            JSON.stringify({
              data: {
                repository: {
                  nameWithOwner: "octocat/hello-world",
                  isPrivate: false,
                  isEmpty: false,
                  defaultBranchRef: {
                    name: "main",
                    target: {
                      history: {
                        totalCount: 2,
                        pageInfo: { hasNextPage: false, endCursor: null },
                        nodes: [
                          {
                            oid: "abc111",
                            authoredDate: "2025-05-01T22:15:00Z",
                            committedDate: "2025-05-02T09:00:00Z",
                            author: {
                              date: "2025-05-01T22:15:00Z",
                              user: { login: "OctoCat" },
                            },
                          },
                          {
                            // Duplicate OID across branch/repo scan must be deduplicated
                            oid: "abc111",
                            authoredDate: "2025-05-01T22:15:00Z",
                            committedDate: "2025-05-02T09:00:00Z",
                            author: {
                              date: "2025-05-01T22:15:00Z",
                              user: { login: "OctoCat" },
                            },
                          },
                        ],
                      },
                    },
                  },
                },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        }

        return new Response("unexpected query", { status: 400 })
      },
    })

    const registry = createProviderRegistry().register(provider)
    const { recap } = await generateRecapWithMeta(
      { platform: "github", username: "OctoCat", year: 2025 },
      { registry, cacheStore: store, now: () => new Date("2026-02-01T00:00:00Z") }
    )

    expect(prPageCalls).toBe(2)
    expect(recap.insights?.pullRequests?.openedInYear).toBe(2)
    expect(recap.insights?.pullRequests?.openedInYearMergedByCutoff).toBe(1)
    expect(recap.insights?.pullRequests?.closedWithoutMergeAtCutoff).toBe(1)
    expect(recap.insights?.pullRequests?.coverage.status).toBe("partial")

    expect(recap.insights?.commitTime?.accessibleCommitCount).toBe(1)
    expect(recap.insights?.commitTime?.inaccessibleRepoCount).toBe(1)
    expect(recap.insights?.commitTime?.coverage.status).toBe("partial")
    expect(
      recap.insights?.commitTime?.coverage.explanation.includes(
        "Based on accessible commit history"
      )
    ).toBe(true)
    expect(recap.insights?.repositories?.topRepositories).toHaveLength(2)
  })
})

