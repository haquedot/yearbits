import type {
  Coverage,
  MetricCoverageMeta,
  Period,
} from "@/features/wrapped"

export function buildCoverageMeta(params: {
  status: Coverage
  source: string
  period: Period
  retrievedAt: string
  explanation: string
  truncated?: boolean
  accessibleRepoCount?: number
  retrievedSampleSize?: number
}): MetricCoverageMeta {
  return {
    status: params.status,
    source: params.source,
    reportingPeriod: {
      start: params.period.start,
      endExclusive: params.period.endExclusive,
      asOf: params.period.asOf,
      isYearToDate: params.period.isYearToDate,
    },
    ...(params.accessibleRepoCount !== undefined
      ? { accessibleRepoCount: params.accessibleRepoCount }
      : {}),
    ...(params.retrievedSampleSize !== undefined
      ? { retrievedSampleSize: params.retrievedSampleSize }
      : {}),
    truncated: Boolean(params.truncated),
    explanation: params.explanation,
    retrievedAt: params.retrievedAt,
  }
}

