import type { NormalizedContributionDay } from "@/features/github/domain/github.types"
import type { Coverage, Metric } from "@/features/wrapped"
import { addUtcDays } from "@/lib/dates"

export interface StreakSpan {
  length: number
  startDate: string | null
  endDate: string | null
}

export interface StreakAnalyticsResult {
  activeDays: number
  longestStreak: StreakSpan
  endingStreak: number
  consistencyPercent: number | null
}

/**
 * Pure calendar-based streak and consistency calculation.
 * Unknown/missing dates break consecutive runs and suppress exact consistency percentages.
 */
export function analyzeStreaks(
  days: readonly NormalizedContributionDay[],
  eligibleElapsedDays: number,
  coverage: Coverage,
  eligibleEndExclusiveDate: string | null
): StreakAnalyticsResult {
  let activeDays = 0
  let currentLength = 0
  let currentStart: string | null = null
  let prevObservedDate: string | null = null

  let bestLength = 0
  let bestStart: string | null = null
  let bestEnd: string | null = null

  for (const day of days) {
    if (day.status !== "observed" || day.count === null) {
      currentLength = 0
      currentStart = null
      prevObservedDate = null
      continue
    }

    if (day.count > 0) {
      activeDays += 1
      const isConsecutive =
        prevObservedDate !== null && addUtcDays(prevObservedDate, 1) === day.date

      if (isConsecutive && currentLength > 0) {
        currentLength += 1
      } else {
        currentLength = 1
        currentStart = day.date
      }

      if (currentLength > bestLength) {
        bestLength = currentLength
        bestStart = currentStart
        bestEnd = day.date
      }
      prevObservedDate = day.date
    } else {
      currentLength = 0
      currentStart = null
      prevObservedDate = day.date
    }
  }

  // Ending streak is consecutive positive days ending on the period's final eligible observed day
  let endingStreak = 0
  if (eligibleEndExclusiveDate !== null) {
    const expectedFinalDay = addUtcDays(eligibleEndExclusiveDate, -1)
    const eligibleObservedDays = days.filter(
      (day) => day.date <= expectedFinalDay
    )
    const lastDay = eligibleObservedDays.at(-1)

    if (
      lastDay &&
      lastDay.date === expectedFinalDay &&
      lastDay.status === "observed" &&
      lastDay.count !== null &&
      lastDay.count > 0
    ) {
      let cursorDate = expectedFinalDay
      for (let i = eligibleObservedDays.length - 1; i >= 0; i -= 1) {
        const entry = eligibleObservedDays[i]
        if (
          entry &&
          entry.date === cursorDate &&
          entry.status === "observed" &&
          entry.count !== null &&
          entry.count > 0
        ) {
          endingStreak += 1
          cursorDate = addUtcDays(cursorDate, -1)
        } else {
          break
        }
      }
    }
  }

  const consistencyPercent =
    coverage === "complete" && eligibleElapsedDays > 0
      ? Number(((activeDays / eligibleElapsedDays) * 100).toFixed(1))
      : null

  return {
    activeDays,
    longestStreak: {
      length: bestLength,
      startDate: bestStart,
      endDate: bestEnd,
    },
    endingStreak,
    consistencyPercent,
  }
}

export function buildStreakMetrics(
  result: StreakAnalyticsResult,
  coverage: Coverage,
  eligibleElapsedDays: number,
  isPreAccountYear: boolean
): Metric[] {
  const streakCoverage: Coverage = isPreAccountYear ? "unavailable" : coverage
  const consistencyCoverage: Coverage =
    !isPreAccountYear && coverage === "complete" && eligibleElapsedDays > 0
      ? "complete"
      : "unavailable"

  const spanText =
    result.longestStreak.startDate && result.longestStreak.endDate
      ? `${result.longestStreak.startDate} to ${result.longestStreak.endDate}`
      : "No active streak"

  return [
    {
      id: "active-days",
      label: "Active days",
      value: isPreAccountYear ? null : result.activeDays,
      unit: "days",
      coverage: streakCoverage,
      source: "github.contributionCalendar.weeks",
      definition: "Observed UTC days with at least one public contribution.",
    },
    {
      id: "eligible-days",
      label: "Eligible days",
      value: isPreAccountYear ? 0 : eligibleElapsedDays,
      unit: "days",
      coverage: isPreAccountYear ? "unavailable" : "complete",
      source: "period.eligibility",
      definition:
        "Elapsed UTC calendar days in the selected period from account eligibility start.",
    },
    {
      id: "consistency",
      label: "Consistency",
      value: consistencyCoverage === "complete" ? result.consistencyPercent : null,
      unit: "%",
      coverage: consistencyCoverage,
      source: "derived.activeDays / eligibleDays",
      definition:
        "Percentage of eligible UTC days with activity; suppressed when calendar coverage is incomplete.",
    },
    {
      id: "longest-streak",
      label: "Longest streak",
      value: isPreAccountYear ? null : result.longestStreak.length,
      unit: "days",
      coverage: streakCoverage,
      source: "github.contributionCalendar.weeks",
      definition: `Longest consecutive run of observed active UTC days (${spanText}).`,
    },
    {
      id: "longest-streak-span",
      label: "Longest streak span",
      value: isPreAccountYear ? null : spanText,
      coverage: streakCoverage,
      source: "github.contributionCalendar.weeks",
      definition: "UTC date range of the longest observed contribution streak.",
    },
    {
      id: "ending-streak",
      label: "Ending streak",
      value: isPreAccountYear ? null : result.endingStreak,
      unit: "days",
      coverage: streakCoverage,
      source: "github.contributionCalendar.weeks",
      definition:
        "Consecutive active days ending on the period's final eligible UTC day.",
    },
  ]
}

