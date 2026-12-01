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

export function formatIsoDateShort(isoString: string): string {
  return isoString.slice(0, 10)
}

