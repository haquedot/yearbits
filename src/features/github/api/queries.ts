export const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql"

export const GITHUB_WRAPPED_QUERY = /* GraphQL */ `
  query GithubWrapped($login: String!, $from: DateTime!, $to: DateTime!) {
    rateLimit {
      cost
      remaining
      resetAt
    }
    user(login: $login) {
      login
      name
      avatarUrl
      url
      createdAt
      contributionsCollection(from: $from, to: $to) {
        startedAt
        endedAt
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalRepositoryContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`

