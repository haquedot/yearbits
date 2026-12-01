#!/usr/bin/env node

/**
 * Opt-in live GitHub GraphQL smoke check for V02-06.
 * Usage:
 *   GITHUB_TOKEN=... node scripts/smoke-github.mjs [username] [year]
 * Never prints tokens or raw upstream payloads.
 */

const username = process.argv[2] || "octocat"
const yearArg = process.argv[3] || String(new Date().getUTCFullYear() - 1)
const year = Number(yearArg)
const token = process.env.GITHUB_TOKEN

if (!token || !token.trim()) {
  console.error(
    "BLOCKED (V02-06): GITHUB_TOKEN is not set. Set GITHUB_TOKEN in your environment and run `npm run smoke:github`."
  )
  process.exit(1)
}

if (!Number.isInteger(year) || year < 2008 || year > new Date().getUTCFullYear()) {
  console.error(`Invalid year argument: ${yearArg}`)
  process.exit(1)
}

const from = `${year}-01-01T00:00:00.000Z`
const to = `${year}-12-31T23:59:59.999Z`

const query = `
  query SmokeGitHubWrapped($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      createdAt
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        totalRepositoryContributions
        contributionCalendar {
          totalContributions
        }
      }
    }
    rateLimit {
      limit
      remaining
      resetAt
    }
  }
`

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/vnd.github+json",
    "User-Agent": "Yearbits-Smoke/1.0",
  },
  body: JSON.stringify({
    query,
    variables: { login: username, from, to },
  }),
})

if (!response.ok) {
  console.error(`GitHub GraphQL smoke query failed with HTTP ${response.status}.`)
  process.exit(1)
}

const payload = await response.json()
if (Array.isArray(payload.errors) && payload.errors.length > 0) {
  const firstType = payload.errors[0]?.type ?? "GRAPHQL_ERROR"
  console.error(`GitHub GraphQL smoke query returned error (${firstType}).`)
  process.exit(1)
}

const user = payload.data?.user
if (!user) {
  console.error(`GitHub user '${username}' was not returned.`)
  process.exit(1)
}

const summary = {
  login: user.login,
  year,
  totalContributions: user.contributionsCollection?.contributionCalendar?.totalContributions ?? null,
  commits: user.contributionsCollection?.totalCommitContributions ?? null,
  rateLimitRemaining: payload.data?.rateLimit?.remaining ?? null,
}

console.log(JSON.stringify(summary, null, 2))

