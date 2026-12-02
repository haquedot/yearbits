import { buildCoverageMeta } from "@/features/github/analytics/coverage.analytics"
import type { NormalizedGitHubData } from "@/features/github/domain/github.types"
import type {
  Coverage,
  LanguageBreakdownEntry,
  Metric,
  Period,
  RepositoryAnalyticsInsight,
  RepositoryContributionEntry,
} from "@/features/wrapped"

const REPO_RANKING_DEFINITION =
  "Ranked by the sum of GitHub-recognized commit contributions, authored pull requests, authored issues, and pull request reviews per repository during the reporting period."

/**
 * Ranks contributed public and external/organization repositories deterministically
 * and derives language breakdown without using repository lifetime stars/forks.
 */
export function analyzeRepositories(
  data: NormalizedGitHubData,
  period: Period
): RepositoryAnalyticsInsight {
  if (data.isPreAccountYear) {
    return {
      rankingDefinition: REPO_RANKING_DEFINITION,
      mostContributedRepository: null,
      topRepositories: [],
      totalRepositoriesContributed: null,
      ownedRepositoryContributions: 0,
      externalRepositoryContributions: 0,
      languageBreakdown: [],
      coverage: buildCoverageMeta({
        status: "unavailable",
        source: "github.contributionsCollection.*ByRepository",
        period,
        retrievedAt: data.fetchedAt,
        explanation: `Account created in ${data.accountCreatedYear}, after ${period.year}.`,
      }),
    }
  }

  const rawMeasured = data.repositories
    .map((repo) => ({
      repo,
      totalMeasuredContributions:
        repo.commitContributions +
        repo.pullRequestCount +
        repo.issueCount +
        repo.reviewCount,
    }))
    .filter((entry) => entry.totalMeasuredContributions > 0)

  const attributedSum = rawMeasured.reduce(
    (sum, item) => sum + item.totalMeasuredContributions,
    0
  )

  const ranked: RepositoryContributionEntry[] = rawMeasured
    .sort((a, b) => {
      if (b.totalMeasuredContributions !== a.totalMeasuredContributions) {
        return b.totalMeasuredContributions - a.totalMeasuredContributions
      }
      if (b.repo.commitContributions !== a.repo.commitContributions) {
        return b.repo.commitContributions - a.repo.commitContributions
      }
      return a.repo.nameWithOwner.localeCompare(b.repo.nameWithOwner)
    })
    .map(({ repo, totalMeasuredContributions }) => ({
      nameWithOwner: repo.nameWithOwner,
      name: repo.name,
      owner: repo.owner,
      url: repo.url,
      description: repo.description,
      primaryLanguage: repo.primaryLanguage,
      commitContributions: repo.commitContributions,
      pullRequestCount: repo.pullRequestCount,
      issueCount: repo.issueCount,
      reviewCount: repo.reviewCount,
      totalMeasuredContributions,
      percentageOfAttributedActivity:
        attributedSum > 0
          ? Number(((totalMeasuredContributions / attributedSum) * 100).toFixed(1))
          : 0,
      visibility: repo.visibility,
      isOwnedByUser: repo.isOwnedByUser,
      coverage: data.coverage,
    }))

  let ownedRepositoryContributions = 0
  let externalRepositoryContributions = 0
  const languageTotals = new Map<string, number>()

  for (const entry of ranked) {
    if (entry.isOwnedByUser) {
      ownedRepositoryContributions += entry.totalMeasuredContributions
    } else {
      externalRepositoryContributions += entry.totalMeasuredContributions
    }
    if (entry.primaryLanguage) {
      languageTotals.set(
        entry.primaryLanguage,
        (languageTotals.get(entry.primaryLanguage) ?? 0) +
          entry.totalMeasuredContributions
      )
    }
  }

  const languageAttributedSum = Array.from(languageTotals.values()).reduce(
    (s, n) => s + n,
    0
  )
  const languageBreakdown: LanguageBreakdownEntry[] = Array.from(
    languageTotals.entries()
  )
    .sort((a, b) => {
      if (b[1] !== a[1]) {
        return b[1] - a[1]
      }
      return a[0].localeCompare(b[0])
    })
    .map(([name, contributions]) => ({
      name,
      contributions,
      percentage:
        languageAttributedSum > 0
          ? Number(((contributions / languageAttributedSum) * 100).toFixed(1))
          : 0,
    }))

  const hasPrivateOmission =
    data.privateContributionsCount !== null && data.privateContributionsCount > 0
  const hitGraphqlCap = ranked.length >= 100
  const status: Coverage =
    data.coverage === "unavailable"
      ? "unavailable"
      : hitGraphqlCap || hasPrivateOmission || data.coverage === "partial"
        ? "partial"
        : "complete"

  const explanation = hitGraphqlCap
    ? "GitHub GraphQL repository connections cap at 100 repositories per category."
    : hasPrivateOmission
      ? "Public repository breakdown excludes private repository identifiers under read:user scope."
      : "Derived from GitHub repository contribution connections for commits, PRs, issues, and reviews."

  return {
    rankingDefinition: REPO_RANKING_DEFINITION,
    mostContributedRepository: ranked[0] ?? null,
    topRepositories: ranked.slice(0, 5),
    totalRepositoriesContributed: ranked.length,
    ownedRepositoryContributions,
    externalRepositoryContributions,
    languageBreakdown,
    coverage: buildCoverageMeta({
      status,
      source: "github.contributionsCollection.*ByRepository",
      period,
      retrievedAt: data.fetchedAt,
      accessibleRepoCount: ranked.length,
      truncated: hitGraphqlCap,
      explanation,
    }),
  }
}

export function buildRepositoryMetrics(
  repositories: RepositoryAnalyticsInsight
): Metric[] {
  const top = repositories.mostContributedRepository
  return [
    {
      id: "top-repository",
      label: "Top repository",
      value: top ? top.nameWithOwner : null,
      coverage: top ? repositories.coverage.status : "unavailable",
      source: "github.contributionsCollection",
      definition: repositories.rankingDefinition,
    },
    {
      id: "top-repository-contributions",
      label: "Top repository contributions",
      value: top ? top.totalMeasuredContributions : null,
      unit: "contributions",
      coverage: top ? repositories.coverage.status : "unavailable",
      source: "github.contributionsCollection",
      definition: "Measured commits, PRs, issues, and reviews in the top repository.",
    },
  ]
}

