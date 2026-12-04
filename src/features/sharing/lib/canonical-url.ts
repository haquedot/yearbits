import { DEFAULT_APP_URL, normalizeAppUrl } from "@/config/app"
import type { PlatformId } from "@/features/wrapped"

export type ExportSize = "square"

export function buildCanonicalRecapPath(
  platform: PlatformId,
  normalizedUsername: string,
  year: number
): string {
  return `/${platform}/${encodeURIComponent(normalizedUsername)}/${year}`
}

export function buildCanonicalSummaryPath(
  platform: PlatformId,
  normalizedUsername: string,
  year: number
): string {
  return `${buildCanonicalRecapPath(platform, normalizedUsername, year)}/summary`
}

export function buildCanonicalExportPath(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  size: ExportSize = "square"
): string {
  return `/api/v1/export/${platform}/${encodeURIComponent(normalizedUsername)}/${year}?format=png&size=${size}`
}

export function buildCanonicalShareUrl(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  appBaseUrl: string = DEFAULT_APP_URL
): string {
  const origin = normalizeAppUrl(appBaseUrl)
  return `${origin}${buildCanonicalRecapPath(platform, normalizedUsername, year)}`
}

export function buildSafeExportFilename(
  platform: PlatformId,
  normalizedUsername: string,
  year: number,
  includeOwnerAggregate = false
): string {
  const safeUser =
    normalizedUsername
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "profile"
  const scope = includeOwnerAggregate ? "-private-totals" : ""
  return `yearbits-${platform}-${safeUser}-${year}${scope}.png`
}

