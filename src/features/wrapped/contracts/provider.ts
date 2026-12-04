import type { Recap } from "@/features/wrapped/contracts/recap"
import type { UtcPeriod } from "@/lib/dates"

export const PLATFORM_IDS = [
  "github",
  "leetcode",
  "linkedin",
  "twitter",
  "instagram",
] as const

export type PlatformId = (typeof PLATFORM_IDS)[number]

export type Coverage = "complete" | "partial" | "unavailable"

export type Period = UtcPeriod

export interface RecapRequest {
  platform: PlatformId
  username: string
  period: Period
  visibility: "public" | "owner-aggregate"
}

export interface WrappedProvider<Raw, Normalized> {
  readonly id: PlatformId
  normalizeUsername(input: string): string
  fetch(request: RecapRequest): Promise<Raw>
  normalize(raw: Raw, request: RecapRequest): Normalized
  buildRecap(data: Normalized, request: RecapRequest): Recap
}

