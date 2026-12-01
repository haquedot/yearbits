import "server-only"

import { z } from "zod"

import { DEFAULT_APP_URL, MIN_SUPPORTED_YEAR, normalizeAppUrl } from "@/config/app"
import { CACHE_TTLS, RATE_LIMITS } from "@/config/limits"

const nonEmptyOptionalString = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional()

const positiveIntWithDefault = (fallback: number) =>
  z.preprocess((raw) => {
    if (raw === undefined || raw === null || raw === "") {
      return fallback
    }
    return Number(raw)
  }, z.number().int().positive())

export const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  GITHUB_TOKEN: nonEmptyOptionalString,
  APP_URL: z
    .string()
    .optional()
    .transform((value) => normalizeAppUrl(value ?? DEFAULT_APP_URL)),
  CACHE_REDIS_URL: nonEmptyOptionalString.refine(
    (value) => !value || value.startsWith("https://") || value.startsWith("redis://") || value.startsWith("rediss://"),
    "CACHE_REDIS_URL must use https://, redis://, or rediss://"
  ),
  CACHE_REDIS_TOKEN: nonEmptyOptionalString,
  WRAPPED_MIN_YEAR: z.preprocess((raw) => {
    if (raw === undefined || raw === null || raw === "") {
      return MIN_SUPPORTED_YEAR
    }
    return Number(raw)
  }, z.number().int().min(2000).max(2100)),
  WRAPPED_CURRENT_TTL_SECONDS: positiveIntWithDefault(
    CACHE_TTLS.currentYearSeconds
  ),
  WRAPPED_HISTORICAL_TTL_SECONDS: positiveIntWithDefault(
    CACHE_TTLS.historicalYearSeconds
  ),
  WRAPPED_NEGATIVE_TTL_SECONDS: positiveIntWithDefault(
    CACHE_TTLS.negativeSeconds
  ),
  WRAPPED_GENERATION_LIMIT_PER_MINUTE: positiveIntWithDefault(
    RATE_LIMITS.generationPerMinute
  ),
  WRAPPED_EXPORT_LIMIT_PER_MINUTE: positiveIntWithDefault(
    RATE_LIMITS.exportPerMinute
  ),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>

/**
 * Validates server environment variables without throwing on optional local/CI credentials.
 */
export function parseServerEnv(
  rawEnv: Record<string, string | undefined> = process.env
): ServerEnv {
  return serverEnvSchema.parse(rawEnv)
}

/**
 * Validates variables that are mandatory only when running production provider queries or shared caching.
 */
export function assertProductionRequirements(env: ServerEnv): {
  hasGitHubToken: boolean
  hasSharedCache: boolean
  missingForProduction: string[]
} {
  const missingForProduction: string[] = []

  if (!env.GITHUB_TOKEN) {
    missingForProduction.push("GITHUB_TOKEN")
  }
  if (!env.CACHE_REDIS_URL || !env.CACHE_REDIS_TOKEN) {
    missingForProduction.push("CACHE_REDIS_URL / CACHE_REDIS_TOKEN")
  }

  return {
    hasGitHubToken: Boolean(env.GITHUB_TOKEN),
    hasSharedCache: Boolean(env.CACHE_REDIS_URL && env.CACHE_REDIS_TOKEN),
    missingForProduction,
  }
}

let cachedEnv: ServerEnv | null = null

export function getServerEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseServerEnv()
  }
  return cachedEnv
}

