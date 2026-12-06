import { classifyDeveloperPersonality } from "@/features/github/analytics/personality.analytics"
import type { Recap } from "@/features/wrapped"
import { rebucketTimestampsByTimezone } from "@/lib/timezone"

export function localizeVideoRecap(recap: Recap, timezone: string): Recap {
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
