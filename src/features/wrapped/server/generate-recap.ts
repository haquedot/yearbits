import "server-only"

import crypto from "node:crypto"

import type {
  PlatformId,
  RecapRequest,
} from "@/features/wrapped/contracts/provider"
import type { Recap } from "@/features/wrapped/contracts/recap"
import { recapRequestSchema } from "@/features/wrapped/contracts/schemas"
import {
  getPlatformMetadata,
  isPlatformEnabled,
} from "@/features/wrapped/registry/platforms"
import {
  defaultProviderRegistry,
  type ProviderRegistry,
} from "@/features/wrapped/registry/providers.server"
import {
  buildRecapCacheKey,
  buildRecapLockKey,
  readRecapCache,
  writeNegativeRecapCache,
  writeRecapCache,
  type RecapCacheOptions,
} from "@/features/wrapped/server/cache-recap"
import { buildUtcYearPeriod, isSupportedYear } from "@/lib/dates"
import { AppError, isAppError } from "@/lib/errors"
import { getDefaultCacheStore, type CacheStore } from "@/lib/server/cache"
import {
  defaultLogger,
  type CacheLogStatus,
  type StructuredLogger,
} from "@/lib/server/logger"
import { enforceGenerationRateLimit } from "@/lib/server/rate-limit"

export interface GenerateRecapInput {
  platform: PlatformId
  username: string
  year: number
}

export interface GenerateRecapOptions {
  registry?: ProviderRegistry
  now?: () => Date
  isPlatformAllowed?: (platformId: PlatformId) => boolean
  cacheStore?: CacheStore
  cacheOptions?: RecapCacheOptions
  useCache?: boolean
  includeOwnerAggregate?: boolean
  clientKey?: string
  enforceRateLimit?: boolean
  correlationId?: string
  logger?: StructuredLogger
}

export interface GenerateRecapResult {
  recap: Recap
  cacheStatus: CacheLogStatus
  correlationId: string
}

const inFlightRequests = new Map<string, Promise<GenerateRecapResult>>()

function isTransientUpstreamError(error: unknown): boolean {
  if (!isAppError(error)) {
    return false
  }
  return (
    error.code === "PROVIDER_RATE_LIMITED" ||
    error.code === "UPSTREAM_UNAVAILABLE" ||
    error.code === "TIMEOUT" ||
    error.code === "UPSTREAM_ERROR"
  )
}

async function waitBrieflyForPeerCache(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  cacheOptions: RecapCacheOptions
): Promise<Recap | null> {
  for (let i = 0; i < 3; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const lookup = await readRecapCache(
      platform,
      normalizedUsername,
      year,
      cacheOptions
    )
    if (lookup.status === "hit") {
      return lookup.recap
    }
  }
  return null
}

/**
 * Provider-neutral recap orchestration entry point shared by Route Handlers and Server Components.
 * Includes input/year validation, rate limiting, caching, request coalescing, stale fallback, and redacted logging.
 */
export async function generateRecapWithMeta(
  input: GenerateRecapInput,
  options: GenerateRecapOptions = {}
): Promise<GenerateRecapResult> {
  const startedAt = Date.now()
  const correlationId = options.correlationId ?? crypto.randomUUID()
  const logger = options.logger ?? defaultLogger
  const nowFn = options.now ?? (() => new Date())
  const now = nowFn()
  const registry = options.registry ?? defaultProviderRegistry
  const isAllowed = options.isPlatformAllowed ?? isPlatformEnabled
  const useCache = !options.includeOwnerAggregate && (options.useCache ?? true)
  const cacheStore = options.cacheStore ?? getDefaultCacheStore()
  const cacheOptions: RecapCacheOptions = {
    store: cacheStore,
    now: nowFn,
    ...options.cacheOptions,
  }

  try {
    const metadata = getPlatformMetadata(input.platform)
    if (!metadata || !isAllowed(input.platform)) {
      throw new AppError({
        code: "PLATFORM_DISABLED",
        message: `${metadata?.name ?? input.platform} is not currently available.`,
      })
    }

    if (!isSupportedYear(input.year, now, metadata.minYear)) {
      throw new AppError({
        code: "UNSUPPORTED_YEAR",
        message: `Year ${input.year} is outside the supported UTC range (${metadata.minYear}–${now.getUTCFullYear()}).`,
      })
    }

    const provider = registry.get(input.platform)
    const normalizedUsername = provider.normalizeUsername(input.username)
    const cacheKey = buildRecapCacheKey(
      input.platform,
      normalizedUsername,
      input.year
    )

    let staleCandidate: Recap | null = null

    if (useCache) {
      const cached = await readRecapCache(
        input.platform,
        normalizedUsername,
        input.year,
        cacheOptions
      )
      if (cached.status === "hit") {
        logger.log("info", {
          correlationId,
          event: "wrapped.recap.completed",
          platform: input.platform,
          year: input.year,
          durationMs: Date.now() - startedAt,
          cacheStatus: "hit",
          httpStatus: 200,
        })
        return {
          recap: cached.recap,
          cacheStatus: "hit",
          correlationId,
        }
      }
      if (cached.status === "negative-hit") {
        throw new AppError({
          code: "NOT_FOUND",
          message: cached.message,
          retryable: false,
        })
      }
      if (cached.status === "stale") {
        staleCandidate = cached.recap
      }
    }

    if (options.enforceRateLimit) {
      await enforceGenerationRateLimit(options.clientKey ?? "anonymous", {
        store: cacheStore,
      })
    }

    const existingFlight = useCache ? inFlightRequests.get(cacheKey) : undefined
    if (existingFlight) {
      const coalesced = await existingFlight
      logger.log("info", {
        correlationId,
        event: "wrapped.recap.coalesced",
        platform: input.platform,
        year: input.year,
        durationMs: Date.now() - startedAt,
        cacheStatus: coalesced.cacheStatus,
        httpStatus: 200,
      })
      return {
        recap: coalesced.recap,
        cacheStatus: coalesced.cacheStatus,
        correlationId,
      }
    }

    const period = buildUtcYearPeriod(input.year, now)
    const parsedRequest: RecapRequest = recapRequestSchema.parse({
      platform: input.platform,
      username: normalizedUsername,
      period,
      visibility: options.includeOwnerAggregate ? "owner-aggregate" : "public",
    })

    const flightPromise = (async (): Promise<GenerateRecapResult> => {
      const lockKey = buildRecapLockKey(cacheKey)
      const lockOwner = crypto.randomUUID()
      const acquiredLock = useCache
        ? await cacheStore.acquireLock(lockKey, lockOwner, 15)
        : false

      try {
        if (useCache && !acquiredLock) {
          const waited = await waitBrieflyForPeerCache(
            input.platform,
            normalizedUsername,
            input.year,
            cacheOptions
          )
          if (waited) {
            return {
              recap: waited,
              cacheStatus: "hit",
              correlationId,
            }
          }
        }

        const recap = await provider.generate(parsedRequest)
        if (useCache) {
          await writeRecapCache(recap, cacheOptions)
        }
        return {
          recap,
          cacheStatus: useCache ? "miss" : "bypass",
          correlationId,
        }
      } catch (err) {
        if (useCache && isAppError(err) && err.code === "NOT_FOUND") {
          await writeNegativeRecapCache(
            input.platform,
            normalizedUsername,
            input.year,
            err.message,
            cacheOptions
          )
        }

        if (staleCandidate && isTransientUpstreamError(err)) {
          const staleWarning = `Showing cached recap from ${staleCandidate.generatedAt} while ${metadata.name} is temporarily unavailable.`
          const staleRecap: Recap = {
            ...staleCandidate,
            warnings: staleCandidate.warnings.includes(staleWarning)
              ? staleCandidate.warnings
              : [...staleCandidate.warnings, staleWarning],
          }
          return {
            recap: staleRecap,
            cacheStatus: "stale",
            correlationId,
          }
        }

        throw err
      } finally {
        if (acquiredLock) {
          await cacheStore.releaseLock(lockKey, lockOwner)
        }
      }
    })()

    if (useCache) inFlightRequests.set(cacheKey, flightPromise)
    try {
      const result = await flightPromise
      logger.log("info", {
        correlationId,
        event: "wrapped.recap.completed",
        platform: input.platform,
        year: input.year,
        durationMs: Date.now() - startedAt,
        cacheStatus: result.cacheStatus,
        httpStatus: 200,
      })
      return result
    } finally {
      if (useCache) inFlightRequests.delete(cacheKey)
    }
  } catch (error) {
    const errorCode = isAppError(error) ? error.code : "INTERNAL_ERROR"
    const httpStatus = isAppError(error) ? error.status : 500
    logger.log(httpStatus >= 500 ? "error" : "warn", {
      correlationId,
      event: "wrapped.recap.failed",
      platform: input.platform,
      year: input.year,
      durationMs: Date.now() - startedAt,
      httpStatus,
      errorCode,
    })
    throw error
  }
}

export async function generateRecap(
  input: GenerateRecapInput,
  options: GenerateRecapOptions = {}
): Promise<Recap> {
  const result = await generateRecapWithMeta(input, options)
  return result.recap
}
