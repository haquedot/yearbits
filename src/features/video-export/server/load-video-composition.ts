import "server-only"

import { classifyDeveloperPersonality } from "@/features/github/analytics/personality.analytics"
import { buildGitHubStoryManifest } from "@/features/github/scenes/build-story-manifest"
import type { getAuthenticatedGitHubSession } from "@/features/github/server/github-oauth"
import { createGitHubProvider } from "@/features/github/server/github.provider"
import { compositionFrames, videoDimensions, type VideoExportOptions } from "@/features/video-export/video-export"
import { getPlatformMetadata, parseProfileUsernameInput, validateRecap, type Recap } from "@/features/wrapped"
import { buildUtcYearPeriod, parseSupportedYear } from "@/lib/dates"
import { AppError } from "@/lib/errors"
import { getServerEnv } from "@/lib/server/env"
import { rebucketTimestampsByTimezone } from "@/lib/timezone"

function inTimezone(recap: Recap, timezone: string): Recap {
  const insights = recap.insights
  if (!insights?.commitTime?.authoredTimestamps.length) return recap
  const { overview, pullRequests, collaboration, repositories } = insights
  const rhythm = rebucketTimestampsByTimezone(insights.commitTime.authoredTimestamps, timezone)
  const commitTime = { ...insights.commitTime, ...rhythm, accessibleCommitCount: rhythm.sampleCount }
  const personality = overview && pullRequests && collaboration && repositories
    ? classifyDeveloperPersonality({
        commitTime, pullRequests, collaboration, repositories, calendarCoverage: recap.coverage,
        isPreAccountYear: recap.coverage === "unavailable",
        streaks: {
          activeDays: overview.activeDays ?? 0,
          consistencyPercent: overview.consistencyPercent,
          longestStreak: { length: overview.longestStreak ?? 0, startDate: null, endDate: null },
          endingStreak: overview.currentStreak ?? 0,
        },
      })
    : insights.personality
  return { ...recap, insights: { ...insights, commitTime, personality } }
}

export async function loadVideoComposition(
  options: VideoExportOptions,
  session: Awaited<ReturnType<typeof getAuthenticatedGitHubSession>>
) {
  const parsed = parseProfileUsernameInput(options.username)
  if (!parsed.ok) throw new AppError({ code: "INVALID_INPUT", message: parsed.message })
  const username = parsed.normalizedUsername
  if (options.includePrivate && session?.username.toLowerCase() !== username) {
    throw new AppError({ code: "ACCESS_DENIED", message: "Connect the matching GitHub account to export private totals." })
  }
  const now = new Date()
  const year = parseSupportedYear(String(options.year), now, getPlatformMetadata("github")?.minYear)
  const token = options.includePrivate ? session?.accessToken : getServerEnv().GITHUB_TOKEN
  if (!token) {
    throw new AppError({ code: "UPSTREAM_UNAVAILABLE", message: "GitHub data is unavailable for video export." })
  }
  // Keep explicit public and owner-authorized requests out of the shared recap cache
  // and its in-flight coalescer. The worker receives only a validated display manifest.
  const provider = createGitHubProvider({ token, privateScopeAuthorized: options.includePrivate })
  const request = { platform: "github", username, period: buildUtcYearPeriod(year, now), visibility: "public" } as const
  const raw = await provider.fetch(request)
  const recap = validateRecap(provider.buildRecap(provider.normalize(raw, request), request))
  const manifest = buildGitHubStoryManifest(inTimezone(recap, options.timezone))
  if (manifest.scope === "owner-aggregate" && !options.includePrivate) {
    throw new AppError({ code: "ACCESS_DENIED", message: "Private totals require explicit export consent." })
  }
  return {
    manifest,
    username: recap.profile.username,
    displayName: recap.profile.displayName,
    asOf: recap.period.asOf.slice(0, 10),
    aspect: options.aspect,
    motion: options.motion,
    size: videoDimensions(options.aspect, options.resolution),
    frames: compositionFrames(manifest, options.duration),
    audio: options.audio,
  }
}
