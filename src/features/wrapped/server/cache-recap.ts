import "server-only"

import { z } from "zod"

import { ALGORITHM_VERSION } from "@/config/app"
import {
  recapSchema,
  type PlatformId,
  type Recap,
} from "@/features/wrapped"
import { getDefaultCacheStore, type CacheStore } from "@/lib/server/cache"
import { getServerEnv } from "@/lib/server/env"

const cachedRecapEnvelopeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("recap"),
    recap: recapSchema,
    cachedAt: z.string().datetime(),
    softExpiresAt: z.string().datetime(),
  }),
  z.object({
    kind: z.literal("not-found"),
    message: z.string().min(1),
    cachedAt: z.string().datetime(),
  }),
])

export type CachedRecapLookup =
  | { status: "hit"; recap: Recap }
  | { status: "stale"; recap: Recap }
  | { status: "negative-hit"; message: string }
  | { status: "miss" }

/**
 * Builds the canonical versioned cache key per SRS §7.
 */
export function buildRecapCacheKey(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  algorithmVersion: string = ALGORITHM_VERSION
): string {
  return `wrapped:v1:${algorithmVersion}:${platform}:${normalizedUsername.toLowerCase()}:${year}:public`
}

export function buildNegativeCacheKey(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  algorithmVersion: string = ALGORITHM_VERSION
): string {
  return `wrapped:v1:${algorithmVersion}:${platform}:${normalizedUsername.toLowerCase()}:${year}:not-found`
}

export function buildRecapLockKey(cacheKey: string): string {
  return `lock:${cacheKey}`
}

export interface RecapCacheOptions {
  store?: CacheStore
  now?: () => Date
  currentTtlSeconds?: number
  historicalTtlSeconds?: number
  negativeTtlSeconds?: number
}

export async function readRecapCache(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  options: RecapCacheOptions = {}
): Promise<CachedRecapLookup> {
  const store = options.store ?? getDefaultCacheStore()
  const now = (options.now ?? (() => new Date()))()

  try {
    const negativeRaw = await store.get(
      buildNegativeCacheKey(platform, normalizedUsername, year)
    )
    if (negativeRaw) {
      const parsedNeg = cachedRecapEnvelopeSchema.safeParse(
        JSON.parse(negativeRaw)
      )
      if (parsedNeg.success && parsedNeg.data.kind === "not-found") {
        return { status: "negative-hit", message: parsedNeg.data.message }
      }
    }

    const raw = await store.get(
      buildRecapCacheKey(platform, normalizedUsername, year)
    )
    if (!raw) {
      return { status: "miss" }
    }

    const parsed = cachedRecapEnvelopeSchema.safeParse(JSON.parse(raw))
    if (!parsed.success || parsed.data.kind !== "recap") {
      return { status: "miss" }
    }
    if (parsed.data.recap.insights?.overview?.privateScopeIncluded) {
      return { status: "miss" }
    }

    const softExpiryMs = Date.parse(parsed.data.softExpiresAt)
    if (Number.isFinite(softExpiryMs) && now.getTime() > softExpiryMs) {
      return { status: "stale", recap: parsed.data.recap }
    }

    return { status: "hit", recap: parsed.data.recap }
  } catch {
    return { status: "miss" }
  }
}

export async function writeRecapCache(
  recap: Recap,
  options: RecapCacheOptions = {}
): Promise<void> {
  if (recap.insights?.overview?.privateScopeIncluded) return
  const store = options.store ?? getDefaultCacheStore()
  const env = getServerEnv()
  const now = (options.now ?? (() => new Date()))()

  const freshTtlSeconds = recap.period.isYearToDate
    ? (options.currentTtlSeconds ?? env.WRAPPED_CURRENT_TTL_SECONDS)
    : (options.historicalTtlSeconds ?? env.WRAPPED_HISTORICAL_TTL_SECONDS)

  // Keep stale-fallback window at 2x fresh TTL while softExpiresAt triggers fresh revalidation
  const retentionTtlSeconds = freshTtlSeconds * 2
  const softExpiresAt = new Date(
    now.getTime() + freshTtlSeconds * 1000
  ).toISOString()

  const envelope = cachedRecapEnvelopeSchema.parse({
    kind: "recap",
    recap,
    cachedAt: now.toISOString(),
    softExpiresAt,
  })

  try {
    await store.set(
      buildRecapCacheKey(
        recap.platform,
        recap.profile.username,
        recap.period.year
      ),
      JSON.stringify(envelope),
      retentionTtlSeconds
    )
  } catch {
    // Cache write errors never fail a valid generated recap
  }
}

export async function writeNegativeRecapCache(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  message: string,
  options: RecapCacheOptions = {}
): Promise<void> {
  const store = options.store ?? getDefaultCacheStore()
  const env = getServerEnv()
  const now = (options.now ?? (() => new Date()))()
  const ttlSeconds =
    options.negativeTtlSeconds ?? env.WRAPPED_NEGATIVE_TTL_SECONDS

  const envelope = cachedRecapEnvelopeSchema.parse({
    kind: "not-found",
    message,
    cachedAt: now.toISOString(),
  })

  try {
    await store.set(
      buildNegativeCacheKey(platform, normalizedUsername, year),
      JSON.stringify(envelope),
      ttlSeconds
    )
  } catch {
    // Ignore transient cache write errors
  }
}

export async function purgeRecapCache(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  options: RecapCacheOptions = {}
): Promise<void> {
  const store = options.store ?? getDefaultCacheStore()
  await Promise.all([
    store.del(buildRecapCacheKey(platform, normalizedUsername, year)),
    store.del(buildNegativeCacheKey(platform, normalizedUsername, year)),
  ])
}

