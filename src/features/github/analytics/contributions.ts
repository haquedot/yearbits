import type { NormalizedGitHubData } from "@/features/github/domain/github.types"
import type { Metric } from "@/features/wrapped"

/**
 * Derives core annual contribution and category metrics from normalized GitHub data.
 * Calendar total is authoritative; category totals are never summed to reconstruct it.
 */
export function buildCoreContributionMetrics(
  data: NormalizedGitHubData
): Metric[] {
  const coreCoverage = data.isPreAccountYear ? "unavailable" : data.coverage

  return [
    {
      id: "annual-contributions",
      label: "Annual contributions",
      value: data.isPreAccountYear ? null : data.calendarTotalContributions,
      unit: "contributions",
      coverage: coreCoverage,
      source: "github.contributionCalendar.totalContributions",
      definition:
        "Authoritative public GitHub contribution calendar total for the selected UTC period.",
    },
    {
      id: "commit-contributions",
      label: "Commit contributions",
      value: data.isPreAccountYear ? null : data.totals.commits,
      unit: "commits",
      coverage: coreCoverage,
      source: "github.contributionsCollection.totalCommitContributions",
      definition:
        "GitHub-recognized commit contributions (not all local Git commits).",
    },
    {
      id: "pull-requests-opened",
      label: "Pull requests opened",
      value: data.isPreAccountYear ? null : data.totals.pullRequestsOpened,
      unit: "PRs",
      coverage: coreCoverage,
      source: "github.contributionsCollection.totalPullRequestContributions",
      definition:
        "Pull requests opened during the period (distinct from merged PRs).",
    },
    {
      id: "issues-opened",
      label: "Issues opened",
      value: data.isPreAccountYear ? null : data.totals.issuesOpened,
      unit: "issues",
      coverage: coreCoverage,
      source: "github.contributionsCollection.totalIssueContributions",
      definition: "Issues opened during the selected UTC period.",
    },
    {
      id: "pr-reviews",
      label: "PR reviews",
      value: data.isPreAccountYear ? null : data.totals.pullRequestReviews,
      unit: "reviews",
      coverage: coreCoverage,
      source:
        "github.contributionsCollection.totalPullRequestReviewContributions",
      definition: "Pull request reviews submitted during the period.",
    },
    {
      id: "repositories-created",
      label: "Repositories created",
      value: data.isPreAccountYear ? null : data.totals.repositoriesCreated,
      unit: "repos",
      coverage: coreCoverage,
      source: "github.contributionsCollection.totalRepositoryContributions",
      definition: "GitHub repository contributions recorded in the period.",
    },
  ]
}

