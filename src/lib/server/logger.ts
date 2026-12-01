import "server-only"

export type LogLevel = "info" | "warn" | "error"

export type CacheLogStatus =
  | "hit"
  | "miss"
  | "negative-hit"
  | "stale"
  | "bypass"

export interface StructuredLogFields {
  correlationId: string
  event: string
  platform?: string
  year?: number
  durationMs?: number
  cacheStatus?: CacheLogStatus
  providerCost?: number
  providerRemaining?: number
  httpStatus?: number
  errorCode?: string
}

const SECRET_PATTERN =
  /(?:bearer\s+[a-z0-9._-]+|gh[pousr]_[a-zA-Z0-9_]+|github_pat_[a-zA-Z0-9_]+)/gi

export function redactLogText(value: string): string {
  return value.replace(SECRET_PATTERN, "[REDACTED]")
}

export function sanitizeLogFields(
  fields: StructuredLogFields
): StructuredLogFields {
  return {
    correlationId: redactLogText(fields.correlationId),
    event: redactLogText(fields.event),
    ...(fields.platform ? { platform: redactLogText(fields.platform) } : {}),
    ...(fields.year !== undefined ? { year: fields.year } : {}),
    ...(fields.durationMs !== undefined
      ? { durationMs: Math.round(fields.durationMs) }
      : {}),
    ...(fields.cacheStatus ? { cacheStatus: fields.cacheStatus } : {}),
    ...(fields.providerCost !== undefined
      ? { providerCost: fields.providerCost }
      : {}),
    ...(fields.providerRemaining !== undefined
      ? { providerRemaining: fields.providerRemaining }
      : {}),
    ...(fields.httpStatus !== undefined
      ? { httpStatus: fields.httpStatus }
      : {}),
    ...(fields.errorCode ? { errorCode: redactLogText(fields.errorCode) } : {}),
  }
}

export interface StructuredLogger {
  log(level: LogLevel, fields: StructuredLogFields): void
}

export function createStructuredLogger(
  sink: (level: LogLevel, payload: string) => void = (level, payload) => {
    if (process.env.NODE_ENV === "test") {
      return
    }
    if (level === "error") {
      console.error(payload)
    } else if (level === "warn") {
      console.warn(payload)
    } else {
      console.info(payload)
    }
  }
): StructuredLogger {
  return {
    log(level: LogLevel, fields: StructuredLogFields) {
      const sanitized = sanitizeLogFields(fields)
      sink(
        level,
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level,
          ...sanitized,
        })
      )
    },
  }
}

export const defaultLogger = createStructuredLogger()

