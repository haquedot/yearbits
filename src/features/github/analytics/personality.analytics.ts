import type { StreakAnalyticsResult } from "@/features/github/analytics/streaks"
import type {
  CollaborationAnalyticsInsight,
  CommitTimeAnalyticsInsight,
  Coverage,
  DeveloperPersonalityInsight,
  PullRequestAnalyticsInsight,
  RepositoryAnalyticsInsight,
} from "@/features/wrapped"

const MINIMUM_COMMIT_SAMPLE_FOR_CLOCK_PERSONA = 10

function getCategoryPercent(
  commitTime: CommitTimeAnalyticsInsight,
  id: CommitTimeAnalyticsInsight["timeOfDayBreakdown"][number]["id"]
): number {
  return (
    commitTime.timeOfDayBreakdown.find((item) => item.id === id)?.percentage ?? 0
  )
}

function getCategoryCount(
  commitTime: CommitTimeAnalyticsInsight,
  id: CommitTimeAnalyticsInsight["timeOfDayBreakdown"][number]["id"]
): number {
  return commitTime.timeOfDayBreakdown.find((item) => item.id === id)?.count ?? 0
}

/**
 * Deterministic, threshold-driven developer personality classification derived strictly
 * from measured GitHub analytics (never random, with transparent tie-breakers and neutral fallback).
 */
export function classifyDeveloperPersonality(params: {
  commitTime: CommitTimeAnalyticsInsight
  pullRequests: PullRequestAnalyticsInsight
  collaboration: CollaborationAnalyticsInsight
  repositories: RepositoryAnalyticsInsight
  streaks: StreakAnalyticsResult
  isPreAccountYear: boolean
  calendarCoverage: Coverage
}): DeveloperPersonalityInsight {
  const {
    commitTime,
    pullRequests,
    collaboration,
    repositories,
    streaks,
    isPreAccountYear,
    calendarCoverage,
  } = params

  if (isPreAccountYear || calendarCoverage === "unavailable") {
    return {
      id: "the-builder",
      label: "The Builder",
      rule: "Fallback assigned because activity data was unavailable for this reporting period.",
      factualSummary:
        "Activity coverage is currently unavailable for a specialized coding archetype.",
      basedOnAccessibleCommitsOnly: false,
      coverage: "unavailable",
    }
  }

  const commitSample = commitTime.accessibleCommitCount
  const commitCoverage = commitTime.coverage.status
  const hasReliableCommitClock =
    commitSample >= MINIMUM_COMMIT_SAMPLE_FOR_CLOCK_PERSONA &&
    commitCoverage !== "unavailable"

  if (hasReliableCommitClock) {
    const lateNightPct = getCategoryPercent(commitTime, "late-night")
    const nightPct = getCategoryPercent(commitTime, "night")
    const nightCombinedPct = Number((nightPct + lateNightPct).toFixed(1))
    const earlyMorningPct = getCategoryPercent(commitTime, "early-morning")
    const morningPct = getCategoryPercent(commitTime, "morning")
    const afternoonPct = getCategoryPercent(commitTime, "afternoon")
    const eveningPct = getCategoryPercent(commitTime, "evening")

    // Priority tie-break order checks highest specificity first
    if (nightCombinedPct >= 40 && lateNightPct >= 15) {
      return {
        id: "midnight-builder",
        label: "The Midnight Builder",
        rule: `Night + Late Night commits (21:00–04:59 ${commitTime.timezone}) reached ${nightCombinedPct}% (>= 40%) with Late Night (00:00–04:59) at ${lateNightPct}% (>= 15%) across ${commitSample} accessible commits.`,
        factualSummary: `You made ${nightCombinedPct}% of your accessible commits between 9 PM and 5 AM (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    if (nightCombinedPct >= 35) {
      return {
        id: "night-owl",
        label: "Night Owl",
        rule: `Night + Late Night commits (21:00–04:59 ${commitTime.timezone}) reached ${nightCombinedPct}% (>= 35%) across ${commitSample} accessible commits.`,
        factualSummary: `${nightCombinedPct}% of your accessible commits landed between 21:00 and 04:59 (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    if (earlyMorningPct >= 30) {
      return {
        id: "early-bird",
        label: "Early Bird Developer",
        rule: `Early Morning commits (05:00–08:59 ${commitTime.timezone}) reached ${earlyMorningPct}% (>= 30%) across ${commitSample} accessible commits.`,
        factualSummary: `${earlyMorningPct}% of your ${commitSample} accessible commits happened between 05:00 and 08:59 (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    if (morningPct >= 35) {
      return {
        id: "morning-builder",
        label: "Morning Builder",
        rule: `Morning commits (09:00–11:59 ${commitTime.timezone}) reached ${morningPct}% (>= 35%) across ${commitSample} accessible commits.`,
        factualSummary: `${morningPct}% of your accessible commits were authored during morning hours (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    if (afternoonPct >= 40) {
      return {
        id: "afternoon-architect",
        label: "Afternoon Architect",
        rule: `Afternoon commits (12:00–16:59 ${commitTime.timezone}) reached ${afternoonPct}% (>= 40%) across ${commitSample} accessible commits.`,
        factualSummary: `${afternoonPct}% of your accessible commits took place in the afternoon (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    if (eveningPct >= 35) {
      return {
        id: "sunset-coder",
        label: "Sunset Coder",
        rule: `Evening commits (17:00–20:59 ${commitTime.timezone}) reached ${eveningPct}% (>= 35%) across ${commitSample} accessible commits.`,
        factualSummary: `${eveningPct}% of your accessible commits landed during evening hours (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    if (commitTime.weekdayVsWeekend.weekendPercent >= 40) {
      const weekendPct = commitTime.weekdayVsWeekend.weekendPercent
      return {
        id: "weekend-warrior",
        label: "Weekend Warrior",
        rule: `Weekend commits (Saturday + Sunday in ${commitTime.timezone}) accounted for ${weekendPct}% (>= 40%) across ${commitSample} accessible commits.`,
        factualSummary: `${weekendPct}% of your accessible commits landed on Saturdays and Sundays (${commitTime.timezone}).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }

    // Fallback when commits are evenly distributed across hours
    const sortedCategories = [...commitTime.timeOfDayBreakdown].sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count
      }
      return getCategoryCount(commitTime, b.id) - getCategoryCount(commitTime, a.id)
    })
    const topWindow = sortedCategories[0]
    if (
      streaks.consistencyPercent !== null &&
      streaks.consistencyPercent >= 50
    ) {
      return {
        id: "consistent-builder",
        label: "Consistent Builder",
        rule: `No single time window dominated >= 35%; year consistency reached ${streaks.consistencyPercent}% (>= 50%).`,
        factualSummary: `You contributed on ${streaks.activeDays} days (${streaks.consistencyPercent}% consistency) across balanced hours.`,
        basedOnAccessibleCommitsOnly: false,
        coverage: calendarCoverage,
      }
    }

    if (topWindow && topWindow.percentage > 0) {
      return {
        id: "the-builder",
        label: "The Builder",
        rule: `Commit timestamps were distributed across day parts (top window: ${topWindow.label} at ${topWindow.percentage}%, below single-window specialization thresholds).`,
        factualSummary: `Balanced coding cadence across the clock, led slightly by ${topWindow.label} (${topWindow.percentage}%).`,
        basedOnAccessibleCommitsOnly: true,
        coverage: commitCoverage,
      }
    }
  }

  // Non-clock behavioral rules when commit clock sample < 10 or unavailable
  const externalRepos = collaboration.externalRepositoriesCount ?? 0
  const reviews = pullRequests.reviewsSubmitted ?? 0

  if (reviews >= 15 && externalRepos >= 2) {
    return {
      id: "collaboration-champion",
      label: "Collaboration Champion",
      rule: `Pull request reviews (${reviews} >= 15) and external repository participation (${externalRepos} >= 2) met collaboration thresholds.`,
      factualSummary: `You submitted ${reviews} pull request reviews across ${externalRepos} external repositories.`,
      basedOnAccessibleCommitsOnly: false,
      coverage: calendarCoverage,
    }
  }

  if (
    externalRepos >= 3 &&
    repositories.externalRepositoryContributions >
      repositories.ownedRepositoryContributions
  ) {
    return {
      id: "open-source-explorer",
      label: "Open Source Explorer",
      rule: `Contributed to ${externalRepos} external repositories (>= 3) with external contributions exceeding self-owned repo totals.`,
      factualSummary: `Most of your measured repository activity spanned ${externalRepos} external projects.`,
      basedOnAccessibleCommitsOnly: false,
      coverage: repositories.coverage.status,
    }
  }

  if (
    (streaks.consistencyPercent !== null && streaks.consistencyPercent >= 50) ||
    streaks.longestStreak.length >= 21
  ) {
    return {
      id: "consistent-builder",
      label: "Consistent Builder",
      rule: `Active-day consistency (${streaks.consistencyPercent ?? "n/a"}%) or longest streak (${streaks.longestStreak.length} days) met consistency threshold.`,
      factualSummary: `You showed up on ${streaks.activeDays} days with a longest streak of ${streaks.longestStreak.length} days.`,
      basedOnAccessibleCommitsOnly: false,
      coverage: calendarCoverage,
    }
  }

  return {
    id: "the-builder",
    label: "The Builder",
    rule:
      commitSample < MINIMUM_COMMIT_SAMPLE_FOR_CLOCK_PERSONA
        ? `Accessible commit sample (${commitSample}) is below the ${MINIMUM_COMMIT_SAMPLE_FOR_CLOCK_PERSONA}-commit threshold required for clock specialization.`
        : "Measured activity did not concentrate heavily into a single specialized archetype.",
    factualSummary: "Steady, factual progress captured across your measured GitHub activity.",
    basedOnAccessibleCommitsOnly: commitSample > 0,
    coverage: commitSample < MINIMUM_COMMIT_SAMPLE_FOR_CLOCK_PERSONA ? "partial" : calendarCoverage,
  }
}

