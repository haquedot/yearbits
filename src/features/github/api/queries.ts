export const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql"

const REPOSITORY_SUMMARY_FRAGMENT = /* GraphQL */ `
  fragment RepoSummaryFields on Repository {
    name
    nameWithOwner
    url
    description
    isPrivate
    owner {
      login
    }
    primaryLanguage {
      name
    }
  }
`

export const GITHUB_WRAPPED_QUERY = /* GraphQL */ `
  ${REPOSITORY_SUMMARY_FRAGMENT}
  query GithubWrapped($login: String!, $from: DateTime!, $to: DateTime!) {
    rateLimit {
      cost
      remaining
      resetAt
    }
    user(login: $login) {
      id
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
        commitContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            ...RepoSummaryFields
          }
        }
        pullRequestContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            ...RepoSummaryFields
          }
        }
        issueContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            ...RepoSummaryFields
          }
        }
        pullRequestReviewContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            ...RepoSummaryFields
          }
        }
      }
    }
  }
`

export const GITHUB_PR_SEARCH_QUERY = /* GraphQL */ `
  ${REPOSITORY_SUMMARY_FRAGMENT}
  query GithubPullRequestSearch($query: String!, $first: Int!, $after: String) {
    rateLimit {
      cost
      remaining
      resetAt
    }
    search(query: $query, type: ISSUE, first: $first, after: $after) {
      issueCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        __typename
        ... on PullRequest {
          id
          number
          createdAt
          closedAt
          mergedAt
          merged
          state
          repository {
            ...RepoSummaryFields
          }
          timelineItems(last: 15, itemTypes: [CLOSED_EVENT, REOPENED_EVENT]) {
            pageInfo {
              hasPreviousPage
            }
            nodes {
              __typename
              ... on ClosedEvent {
                createdAt
              }
              ... on ReopenedEvent {
                createdAt
              }
            }
          }
        }
      }
    }
  }
`

export const GITHUB_ISSUE_SEARCH_QUERY = /* GraphQL */ `
  ${REPOSITORY_SUMMARY_FRAGMENT}
  query GithubIssueSearch($query: String!, $first: Int!, $after: String) {
    rateLimit {
      cost
      remaining
      resetAt
    }
    search(query: $query, type: ISSUE, first: $first, after: $after) {
      issueCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        __typename
        ... on Issue {
          id
          number
          createdAt
          closedAt
          state
          stateReason
          repository {
            ...RepoSummaryFields
          }
          timelineItems(last: 15, itemTypes: [CLOSED_EVENT, REOPENED_EVENT]) {
            pageInfo {
              hasPreviousPage
            }
            nodes {
              __typename
              ... on ClosedEvent {
                createdAt
                stateReason
                actor {
                  login
                }
              }
              ... on ReopenedEvent {
                createdAt
              }
            }
          }
        }
      }
    }
  }
`

export const GITHUB_REPO_COMMITS_QUERY = /* GraphQL */ `
  query GithubRepoCommits(
    $owner: String!
    $name: String!
    $authorId: ID!
    $since: GitTimestamp!
    $until: GitTimestamp!
    $first: Int!
    $after: String
  ) {
    rateLimit {
      cost
      remaining
      resetAt
    }
    repository(owner: $owner, name: $name) {
      nameWithOwner
      isPrivate
      isEmpty
      defaultBranchRef {
        name
        target {
          __typename
          ... on Commit {
            history(
              first: $first
              after: $after
              since: $since
              until: $until
              author: { id: $authorId }
            ) {
              totalCount
              pageInfo {
                hasNextPage
                endCursor
              }
              nodes {
                oid
                authoredDate
                committedDate
                author {
                  date
                  user {
                    login
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`
