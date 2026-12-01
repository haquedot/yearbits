export const APP_NAME = "Yearbits"

export const APP_TAGLINE = "One place. Every profile. Your entire year."

export const APP_DESCRIPTION =
  "Generate your personalized GitHub year in review with beautiful, shareable insights."

export const MIN_SUPPORTED_YEAR = 2008

export const DEFAULT_TIMEZONE = "UTC" as const

export const SCHEMA_VERSION = 1 as const

export const ALGORITHM_VERSION = "2026.1.0"

export const TRUSTED_AVATAR_HOSTS = ["avatars.githubusercontent.com"] as const

export const DEFAULT_APP_URL = "http://localhost:3000"

/**
 * Normalizes the application base URL and strips any trailing slash.
 */
export function normalizeAppUrl(rawUrl?: string): string {
  const candidate = rawUrl?.trim() || DEFAULT_APP_URL
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_APP_URL
    }
    return parsed.toString().replace(/\/+$/, "")
  } catch {
    return DEFAULT_APP_URL
  }
}

