export type AppErrorCode =
  | "INVALID_INPUT"
  | "UNSUPPORTED_YEAR"
  | "PLATFORM_DISABLED"
  | "NOT_FOUND"
  | "ACCESS_DENIED"
  | "RATE_LIMITED"
  | "PROVIDER_RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "UPSTREAM_UNAVAILABLE"
  | "TIMEOUT"
  | "INTERNAL_ERROR"

export const ERROR_HTTP_STATUS: Record<AppErrorCode, number> = {
  INVALID_INPUT: 400,
  UNSUPPORTED_YEAR: 400,
  PLATFORM_DISABLED: 404,
  NOT_FOUND: 404,
  ACCESS_DENIED: 403,
  RATE_LIMITED: 429,
  PROVIDER_RATE_LIMITED: 429,
  UPSTREAM_ERROR: 502,
  UPSTREAM_UNAVAILABLE: 503,
  TIMEOUT: 504,
  INTERNAL_ERROR: 500,
}

export interface PublicErrorPayload {
  error: {
    code: AppErrorCode
    message: string
    retryable: boolean
    requestId: string
    retryAfterSeconds?: number
  }
}

export class AppError extends Error {
  readonly code: AppErrorCode
  readonly status: number
  readonly retryable: boolean
  readonly retryAfterSeconds?: number

  constructor(options: {
    code: AppErrorCode
    message: string
    retryable?: boolean
    retryAfterSeconds?: number
    cause?: unknown
  }) {
    super(options.message, { cause: options.cause })
    this.name = "AppError"
    this.code = options.code
    this.status = ERROR_HTTP_STATUS[options.code]
    this.retryable =
      options.retryable ??
      (options.code === "RATE_LIMITED" ||
        options.code === "PROVIDER_RATE_LIMITED" ||
        options.code === "UPSTREAM_ERROR" ||
        options.code === "UPSTREAM_UNAVAILABLE" ||
        options.code === "TIMEOUT")
    this.retryAfterSeconds = options.retryAfterSeconds
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError
}

/**
 * Serializes any error into a public-safe payload without leaking internal details or secrets.
 */
export function toPublicErrorPayload(
  error: unknown,
  requestId: string
): { status: number; body: PublicErrorPayload } {
  if (isAppError(error)) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          retryable: error.retryable,
          requestId,
          ...(error.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: error.retryAfterSeconds }
            : {}),
        },
      },
    }
  }

  return {
    status: ERROR_HTTP_STATUS.INTERNAL_ERROR,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred while generating the recap.",
        retryable: false,
        requestId,
      },
    },
  }
}

