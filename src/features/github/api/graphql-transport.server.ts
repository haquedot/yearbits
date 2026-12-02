import "server-only"

import { type ZodType } from "zod"

import { UPSTREAM_LIMITS } from "@/config/limits"
import { GITHUB_GRAPHQL_ENDPOINT } from "@/features/github/api/queries"
import type { GitHubRateLimitInfo } from "@/features/github/domain/github.types"
import { AppError } from "@/lib/errors"

export interface GitHubClientOptions {
  token?: string
  fetchFn?: typeof fetch
  timeoutMs?: number
  maxRetries?: number
  maxPayloadBytes?: number
  sleepFn?: (ms: number) => Promise<void>
  now?: () => Date
  includeExtendedAnalytics?: boolean
  privateScopeAuthorized?: boolean
}

export interface ResolvedGitHubTransportOptions {
  token: string
  fetchFn: typeof fetch
  timeoutMs: number
  maxRetries: number
  maxPayloadBytes: number
  sleepFn: (ms: number) => Promise<void>
  now: () => Date
}

export function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function parseRetryAfterSeconds(headers: Headers): number | undefined {
  const retryAfter = headers.get("retry-after")
  if (retryAfter) {
    const numeric = Number(retryAfter)
    if (Number.isFinite(numeric) && numeric >= 0) {
      return Math.ceil(numeric)
    }
    const parsedDate = Date.parse(retryAfter)
    if (!Number.isNaN(parsedDate)) {
      return Math.max(1, Math.ceil((parsedDate - Date.now()) / 1000))
    }
  }

  const resetEpoch = headers.get("x-ratelimit-reset")
  if (resetEpoch) {
    const epochSeconds = Number(resetEpoch)
    if (Number.isFinite(epochSeconds)) {
      return Math.max(1, Math.ceil(epochSeconds - Date.now() / 1000))
    }
  }

  return undefined
}

export function computeResetSecondsFromIso(
  resetAtIso?: string,
  nowMs: number = Date.now()
): number | undefined {
  if (!resetAtIso) {
    return undefined
  }
  const resetMs = Date.parse(resetAtIso)
  if (Number.isNaN(resetMs)) {
    return undefined
  }
  return Math.max(1, Math.ceil((resetMs - nowMs) / 1000))
}

function isRetryableError(error: unknown): boolean {
  if (error instanceof AppError) {
    return (
      error.code === "UPSTREAM_UNAVAILABLE" ||
      error.code === "TIMEOUT" ||
      error.code === "UPSTREAM_ERROR"
    )
  }
  return false
}

async function readBoundedText(
  response: Response,
  maxBytes: number
): Promise<string> {
  const contentLength = response.headers.get("content-length")
  if (contentLength) {
    const declared = Number(contentLength)
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new AppError({
        code: "UPSTREAM_ERROR",
        message: "GitHub response exceeded allowed size budget.",
        retryable: false,
      })
    }
  }

  const text = await response.text()
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    throw new AppError({
      code: "UPSTREAM_ERROR",
      message: "GitHub response exceeded allowed size budget.",
      retryable: false,
    })
  }

  return text
}

export interface GraphQLErrorAwarePayload {
  data?: {
    rateLimit?: GitHubRateLimitInfo | null
  } | null
  errors?: Array<{
    type?: string
    message: string
    path?: Array<string | number>
  }>
}

export function mapCommonGraphQLErrors(
  parsed: GraphQLErrorAwarePayload,
  nowMs: number,
  notFoundMessage: string
): AppError | null {
  const errors = parsed.errors
  if (!errors || errors.length === 0) {
    return null
  }

  const notFound = errors.find((e) => e.type === "NOT_FOUND")
  if (notFound) {
    return new AppError({
      code: "NOT_FOUND",
      message: notFoundMessage,
      retryable: false,
    })
  }

  const rateLimited = errors.find(
    (e) => e.type === "RATE_LIMITED" || /rate limit/i.test(e.message)
  )
  if (rateLimited) {
    return new AppError({
      code: "PROVIDER_RATE_LIMITED",
      message: "GitHub is temporarily busy. Please try again later.",
      retryable: true,
      retryAfterSeconds: computeResetSecondsFromIso(
        parsed.data?.rateLimit?.resetAt,
        nowMs
      ),
    })
  }

  const forbidden = errors.find((e) => e.type === "FORBIDDEN")
  if (forbidden) {
    return new AppError({
      code: "ACCESS_DENIED",
      message: "Access to this GitHub profile data was denied.",
      retryable: false,
    })
  }

  return null
}

/**
 * Shared bounded GitHub GraphQL HTTP transport with retries, timeouts, payload bounds, and safe error mapping.
 */
export async function executeGitHubGraphQL<TResponse>(
  params: {
    query: string
    variables: Record<string, unknown>
  },
  schema: ZodType<TResponse>,
  options: ResolvedGitHubTransportOptions
): Promise<TResponse> {
  let attempt = 0
  let lastError: unknown

  while (attempt <= options.maxRetries) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), options.timeoutMs)

    try {
      const response = await options.fetchFn(GITHUB_GRAPHQL_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${options.token}`,
          "User-Agent": "yearbits-app/1.0",
        },
        body: JSON.stringify(params),
        signal: controller.signal,
        cache: "no-store",
      })

      if (response.status === 401) {
        throw new AppError({
          code: "UPSTREAM_UNAVAILABLE",
          message: "GitHub integration credential is invalid or expired.",
          retryable: false,
        })
      }

      if (response.status === 429) {
        throw new AppError({
          code: "PROVIDER_RATE_LIMITED",
          message: "GitHub is temporarily busy. Please try again later.",
          retryable: true,
          retryAfterSeconds: parseRetryAfterSeconds(response.headers),
        })
      }

      if (response.status === 403) {
        const remaining = response.headers.get("x-ratelimit-remaining")
        const retryAfter = parseRetryAfterSeconds(response.headers)
        if (remaining === "0" || retryAfter !== undefined) {
          throw new AppError({
            code: "PROVIDER_RATE_LIMITED",
            message: "GitHub is temporarily busy. Please try again later.",
            retryable: true,
            retryAfterSeconds: retryAfter,
          })
        }
        throw new AppError({
          code: "ACCESS_DENIED",
          message: "GitHub denied access to this public resource.",
          retryable: false,
        })
      }

      if (response.status >= 500) {
        throw new AppError({
          code: "UPSTREAM_UNAVAILABLE",
          message: "GitHub is temporarily unavailable. Please try again shortly.",
          retryable: true,
        })
      }

      if (!response.ok) {
        throw new AppError({
          code: "UPSTREAM_ERROR",
          message: "GitHub rejected the profile data request.",
          retryable: false,
        })
      }

      const rawText = await readBoundedText(response, options.maxPayloadBytes)
      let jsonBody: unknown
      try {
        jsonBody = JSON.parse(rawText)
      } catch (err) {
        throw new AppError({
          code: "UPSTREAM_ERROR",
          message: "GitHub returned a malformed response payload.",
          retryable: true,
          cause: err,
        })
      }

      const parsedResult = schema.safeParse(jsonBody)
      if (!parsedResult.success) {
        throw new AppError({
          code: "UPSTREAM_ERROR",
          message: "GitHub response failed schema validation.",
          retryable: false,
          cause: parsedResult.error,
        })
      }

      return parsedResult.data
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        lastError = new AppError({
          code: "TIMEOUT",
          message: "Timed out waiting for GitHub to respond.",
          retryable: true,
          cause: error,
        })
      } else if (error instanceof AppError) {
        lastError = error
      } else {
        lastError = new AppError({
          code: "UPSTREAM_UNAVAILABLE",
          message: "Unable to reach GitHub right now. Please try again.",
          retryable: true,
          cause: error,
        })
      }

      if (attempt >= options.maxRetries || !isRetryableError(lastError)) {
        throw lastError
      }

      const backoffMs = 200 * 2 ** attempt + Math.floor(Math.random() * 120)
      attempt += 1
      await options.sleepFn(backoffMs)
    } finally {
      clearTimeout(timer)
    }
  }

  throw lastError
}

export function resolveTransportOptions(
  token: string,
  clientOptions: GitHubClientOptions = {}
): ResolvedGitHubTransportOptions {
  return {
    token,
    fetchFn: clientOptions.fetchFn ?? fetch,
    timeoutMs: clientOptions.timeoutMs ?? UPSTREAM_LIMITS.upstreamTimeoutMs,
    maxRetries: clientOptions.maxRetries ?? 1,
    maxPayloadBytes:
      clientOptions.maxPayloadBytes ?? UPSTREAM_LIMITS.maxPayloadBytes,
    sleepFn: clientOptions.sleepFn ?? defaultSleep,
    now: clientOptions.now ?? (() => new Date()),
  }
}

