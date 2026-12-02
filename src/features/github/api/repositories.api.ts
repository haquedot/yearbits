import type {
  GitHubContributionsCollectionRaw,
  GitHubRepoMetadataRaw,
  NormalizedRepositoryBucket,
} from "@/features/github/domain/github.types"

const SAFE_REPO_FALLBACK_URL = "https://github.com"

function sanitizeRepoUrl(rawUrl: string, nameWithOwner: string, isPrivate: boolean): string {
  if (isPrivate) {
    return SAFE_REPO_FALLBACK_URL
  }
  try {
    const parsed = new URL(rawUrl)
    if (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === "github.com"
    ) {
      return parsed.toString()
    }
  } catch {
    // Fallback below
  }
  return `https://github.com/${nameWithOwner}`
}

function sanitizeRepoText(raw: string | null | undefined, maxLength = 200): string | null {
  if (!raw) {
    return null
  }
  const compact = raw.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim()
  if (!compact) {
    return null
  }
  return compact.length > maxLength ? `${compact.slice(0, maxLength - 1)}…` : compact
}

/**
 * Normalizes and redacts private repository metadata when private repository details
 * are not authorized for public display.
 */
export function normalizeRepositoryMetadata(
  repo: GitHubRepoMetadataRaw,
  requestedUsername: string,
  privateCounter?: { index: number }
): Omit<
  NormalizedRepositoryBucket,
  "commitContributions" | "pullRequestCount" | "issueCount" | "reviewCount"
> {
  const isPrivate = Boolean(repo.isPrivate)
  if (isPrivate) {
    const ordinal = privateCounter ? (privateCounter.index += 1) : 1
    return {
      nameWithOwner: `private/repository-${ordinal}`,
      name: `Private repository #${ordinal}`,
      owner: "private",
      url: SAFE_REPO_FALLBACK_URL,
      description: null,
      primaryLanguage: repo.primaryLanguage?.name?.trim() || null,
      visibility: "private",
      isOwnedByUser: false,
    }
  }

  const parts = repo.nameWithOwner.split("/")
  const owner = repo.owner?.login?.trim() || parts[0]?.trim() || requestedUsername
  const name = repo.name.trim() || parts[1]?.trim() || repo.nameWithOwner

  return {
    nameWithOwner: `${owner}/${name}`,
    name,
    owner,
    url: sanitizeRepoUrl(repo.url, `${owner}/${name}`, false),
    description: sanitizeRepoText(repo.description),
    primaryLanguage: sanitizeRepoText(repo.primaryLanguage?.name, 48),
    visibility: "public",
    isOwnedByUser: owner.toLowerCase() === requestedUsername.toLowerCase(),
  }
}

/**
 * Aggregates GraphQL repository contribution connections across commits, PRs,
 * issues, and PR reviews into unified repository buckets without double counting.
 */
export function aggregateContributionRepositories(
  collections: readonly GitHubContributionsCollectionRaw[],
  requestedUsername: string
): NormalizedRepositoryBucket[] {
  const map = new Map<string, NormalizedRepositoryBucket>()
  const privateCounter = { index: 0 }

  const upsert = (
    repoRaw: GitHubRepoMetadataRaw,
    updater: (bucket: NormalizedRepositoryBucket) => void
  ) => {
    const key = repoRaw.isPrivate
      ? `private:${repoRaw.nameWithOwner.toLowerCase()}`
      : repoRaw.nameWithOwner.toLowerCase()

    let existing = map.get(key)
    if (!existing) {
      const normalized = normalizeRepositoryMetadata(
        repoRaw,
        requestedUsername,
        privateCounter
      )
      existing = {
        ...normalized,
        commitContributions: 0,
        pullRequestCount: 0,
        issueCount: 0,
        reviewCount: 0,
      }
      map.set(key, existing)
    }
    updater(existing)
  }

  for (const collection of collections) {
    for (const entry of collection.commitContributionsByRepository ?? []) {
      upsert(entry.repository, (b) => {
        b.commitContributions += entry.contributions.totalCount
      })
    }
    for (const entry of collection.pullRequestContributionsByRepository ?? []) {
      upsert(entry.repository, (b) => {
        b.pullRequestCount += entry.contributions.totalCount
      })
    }
    for (const entry of collection.issueContributionsByRepository ?? []) {
      upsert(entry.repository, (b) => {
        b.issueCount += entry.contributions.totalCount
      })
    }
    for (const entry of collection.pullRequestReviewContributionsByRepository ?? []) {
      upsert(entry.repository, (b) => {
        b.reviewCount += entry.contributions.totalCount
      })
    }
  }

  return Array.from(map.values())
}

