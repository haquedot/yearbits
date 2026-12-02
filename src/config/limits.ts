export const CACHE_TTLS = {
  currentYearSeconds: 3600,
  historicalYearSeconds: 86400,
  negativeSeconds: 300,
} as const

export const RATE_LIMITS = {
  generationPerMinute: 10,
  exportPerMinute: 5,
} as const

export const UPSTREAM_LIMITS = {
  requestDeadlineMs: 12_000,
  enrichmentDeadlineMs: 10_000,
  upstreamTimeoutMs: 8_000,
  maxRepositoriesSample: 25,
  maxSearchPages: 5,
  maxSearchPerPage: 100,
  maxCommitPagesPerRepo: 3,
  maxCommitSamples: 1_500,
  enrichmentConcurrency: 4,
  maxPayloadBytes: 2_000_000,
} as const

export const EXPORT_LIMITS = {
  squareWidth: 1080,
  squareHeight: 1080,
  portraitWidth: 1080,
  portraitHeight: 1920,
} as const

