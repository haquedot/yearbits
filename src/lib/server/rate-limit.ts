import "server-only"

import { AppError } from "@/lib/errors"
import { getDefaultCacheStore, type CacheStore } from "@/lib/server/cache"
import { getServerEnv } from "@/lib/server/env"

export interface RateLimitConfig {
  store?: CacheStore
  perClientPerMinute?: number
  globalPerMinute?: number
  windowSeconds?: number
}

/**
 * Extracts a normalized client identifier from trusted proxy headers without storing raw IP addresses.
 */
export function extractClientIdentifier(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for")
  const realIp = headers.get("x-real-ip")
  const candidate =
    forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "anonymous"

  // Normalize length and characters to prevent unbounded cache key injection
  return candidate.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64) || "anonymous"
}

/**
 * Enforces per-client and global fixed-window rate limits for recap generation.
 */
export async function enforceGenerationRateLimit(
  clientKey: string,
  config: RateLimitConfig = {}
): Promise<void> {
  const store = config.store ?? getDefaultCacheStore()
  const envLimit = getServerEnv().WRAPPED_GENERATION_LIMIT_PER_MINUTE
  const perClientLimit = config.perClientPerMinute ?? envLimit
  const globalLimit = config.globalPerMinute ?? Math.max(envLimit * 12, 120)
  const windowSeconds = config.windowSeconds ?? 60

  const safeClient = clientKey.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64) || "anonymous"
  const [clientCount, globalCount] = await Promise.all([
    store.incrementWindow(`ratelimit:v1:gen:client:${safeClient}`, windowSeconds),
    store.incrementWindow("ratelimit:v1:gen:global", windowSeconds),
  ])

  if (clientCount > perClientLimit || globalCount > globalLimit) {
    throw new AppError({
      code: "RATE_LIMITED",
      message: "Too many recap requests. Please wait a moment and try again.",
      retryable: true,
      retryAfterSeconds: windowSeconds,
    })
  }
}

/**
 * Enforces per-client and global fixed-window rate limits for PNG export requests.
 */
export async function enforceExportRateLimit(
  clientKey: string,
  config: RateLimitConfig = {}
): Promise<void> {
  const store = config.store ?? getDefaultCacheStore()
  const envLimit = getServerEnv().WRAPPED_EXPORT_LIMIT_PER_MINUTE
  const perClientLimit = config.perClientPerMinute ?? envLimit
  const globalLimit = config.globalPerMinute ?? Math.max(envLimit * 12, 60)
  const windowSeconds = config.windowSeconds ?? 60

  const safeClient =
    clientKey.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64) || "anonymous"
  const [clientCount, globalCount] = await Promise.all([
    store.incrementWindow(
      `ratelimit:v1:export:client:${safeClient}`,
      windowSeconds
    ),
    store.incrementWindow("ratelimit:v1:export:global", windowSeconds),
  ])

  if (clientCount > perClientLimit || globalCount > globalLimit) {
    throw new AppError({
      code: "RATE_LIMITED",
      message:
        "Too many image export requests. Please wait a moment before downloading again.",
      retryable: true,
      retryAfterSeconds: windowSeconds,
    })
  }
}

