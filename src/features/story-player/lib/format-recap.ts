import type { Coverage, Metric, Recap } from "@/features/wrapped"

export function formatMetricValue(metric: Metric): string {
  if (metric.value === null) {
    return "Unavailable"
  }
  if (typeof metric.value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: Number.isInteger(metric.value) ? 0 : 1,
    }).format(metric.value)
  }
  return metric.value
}

export function resolveCoverageLabel(
  coverage: Coverage,
  isYearToDate: boolean
): string {
  if (coverage === "unavailable") {
    return "Calendar Unavailable"
  }
  if (coverage === "partial") {
    return isYearToDate ? "Year to Date · Partial Coverage" : "Partial Coverage"
  }
  return isYearToDate ? "Year to Date (UTC)" : "Complete Year (UTC)"
}

export function resolveCoverageBadgeVariant(
  coverage: Coverage
): "default" | "secondary" | "outline" | "destructive" {
  if (coverage === "complete") {
    return "secondary"
  }
  if (coverage === "partial") {
    return "outline"
  }
  return "destructive"
}

export function pickMetrics(
  recap: Recap,
  metricIds: readonly string[]
): Metric[] {
  const byId = new Map(recap.metrics.map((metric) => [metric.id, metric]))
  return metricIds
    .map((id) => byId.get(id))
    .filter((metric): metric is Metric => metric !== undefined)
}

const SOURCE_LABELS: Record<string, string> = {
  "github.contributionCalendar.totalContributions":
    "GitHub Contribution Calendar",
  "github.contributionsCollection.totalCommitContributions":
    "GitHub Commit History",
  "github.contributionsCollection.totalPullRequestContributions":
    "GitHub Pull Requests",
  "github.contributionsCollection.totalIssueContributions": "GitHub Issues",
  "github.contributionsCollection.totalPullRequestReviewContributions":
    "GitHub Code Reviews",
  "github.contributionsCollection.totalRepositoryContributions":
    "GitHub Repositories",
  "github.contributionCalendar.weeks": "GitHub Daily Calendar",
  "period.eligibility": "UTC Calendar Window",
  "derived.activeDays / eligibleDays": "Active Day Consistency",
}

/**
 * Maps internal dot-notation metric source paths to human-readable labels for the UI.
 */
export function formatMetricSourceLabel(source: string): string {
  const mapped = SOURCE_LABELS[source]
  if (mapped) {
    return mapped
  }
  if (!source.includes(".")) {
    return source
  }
  return source
    .split(".")
    .pop()!
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase())
}

/**
 * Excludes routine year-to-date status notes from alert banners since the header badge
 * already surfaces the exact YTD UTC cutoff cleanly.
 */
export function filterActionableWarnings(
  warnings: readonly string[]
): string[] {
  return warnings.filter((item) => !/^Year to date through /i.test(item.trim()))
}

export function formatIsoDateShort(isoString: string): string {
  return isoString.slice(0, 10)
}

