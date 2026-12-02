import {
  recapSchema,
  type Metric,
  type Recap,
  type Scene,
  type SeriesPoint,
} from "@/features/wrapped"
import { formatUtcDate } from "@/lib/dates"
import type { LeetCodeArchiveInput } from "@/features/leetcode/domain/leetcode-import.schema"

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

function toUtcDateKey(rawKey: string | number): string | null {
  if (typeof rawKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawKey)) {
    return rawKey
  }
  const numeric = Number(rawKey)
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return null
  }
  const ms = numeric < 10_000_000_000 ? numeric * 1000 : numeric
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return formatUtcDate(date)
}

function resolveIntensityLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 9) return 3
  return 4
}

export function buildLeetCodeRecapFromArchive(
  archive: LeetCodeArchiveInput,
  selectedYear?: number,
  now: Date = new Date()
): Recap {
  const year = selectedYear ?? archive.year ?? now.getUTCFullYear()
  const isCurrentYear = year === now.getUTCFullYear()
  const window = {
    year,
    start: `${year}-01-01T00:00:00.000Z`,
    endExclusive: `${year + 1}-01-01T00:00:00.000Z`,
    asOf: isCurrentYear ? now.toISOString() : `${year}-12-31T23:59:59.999Z`,
    timezone: "UTC" as const,
    isYearToDate: isCurrentYear,
  }
  const dayCounts = new Map<string, number>()

  if (archive.submissionCalendar !== undefined) {
    const calendarObj =
      typeof archive.submissionCalendar === "string"
        ? (JSON.parse(archive.submissionCalendar) as Record<string, number>)
        : archive.submissionCalendar

    for (const [rawKey, count] of Object.entries(calendarObj)) {
      const dateKey = toUtcDateKey(rawKey)
      if (dateKey && dateKey.startsWith(`${year}-`) && typeof count === "number") {
        dayCounts.set(dateKey, (dayCounts.get(dateKey) ?? 0) + Math.max(0, count))
      }
    }
  } else if (archive.submissions) {
    for (const sub of archive.submissions) {
      const dateKey = toUtcDateKey(sub.timestamp)
      if (dateKey && dateKey.startsWith(`${year}-`)) {
        dayCounts.set(dateKey, (dayCounts.get(dateKey) ?? 0) + 1)
      }
    }
  }

  const dailyPoints: SeriesPoint[] = []
  const monthTotals = new Array<number>(12).fill(0)
  const weekdayTotals = new Array<number>(7).fill(0)

  let totalSubmissions = 0
  let activeDays = 0
  let longestStreak = 0
  let runningStreak = 0
  let currentStreak = 0
  let eligibleDays = 0

  const startMs = Date.parse(window.start)
  const endMs = Date.parse(window.endExclusive)
  const asOfMs = Date.parse(window.asOf)

  for (let ms = startMs; ms < endMs; ms += 86_400_000) {
    const d = new Date(ms)
    const key = formatUtcDate(d)
    const isFuture = ms > asOfMs

    if (isFuture) {
      dailyPoints.push({ x: key, y: null, level: "future" })
      continue
    }

    eligibleDays += 1
    const count = dayCounts.get(key) ?? 0
    totalSubmissions += count
    monthTotals[d.getUTCMonth()] += count
    weekdayTotals[d.getUTCDay()] += count

    if (count > 0) {
      activeDays += 1
      runningStreak += 1
      if (runningStreak > longestStreak) {
        longestStreak = runningStreak
      }
    } else {
      runningStreak = 0
    }

    dailyPoints.push({
      x: key,
      y: count,
      level: resolveIntensityLevel(count),
    })
  }

  // Trailing active streak up to asOf
  for (let i = dailyPoints.length - 1; i >= 0; i--) {
    const pt = dailyPoints[i]
    if (pt.level === "future") continue
    if ((pt.y ?? 0) > 0) {
      currentStreak += 1
    } else {
      break
    }
  }

  const consistency =
    eligibleDays > 0 ? Math.round((activeDays / eligibleDays) * 100) : 0

  let busiestMonthIdx = 0
  for (let i = 1; i < 12; i++) {
    if (monthTotals[i] > monthTotals[busiestMonthIdx]) {
      busiestMonthIdx = i
    }
  }

  let favoriteWeekdayIdx = 0
  for (let i = 1; i < 7; i++) {
    if (weekdayTotals[i] > weekdayTotals[favoriteWeekdayIdx]) {
      favoriteWeekdayIdx = i
    }
  }

  const monthlyPoints: SeriesPoint[] = MONTH_NAMES.map((label, idx) => ({
    x: label,
    y: monthTotals[idx],
  }))

  const metrics: Metric[] = [
    {
      id: "annual-contributions",
      label: "Annual submissions",
      value: totalSubmissions,
      unit: "submissions",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "Total recorded submissions in the uploaded UTC year.",
    },
    {
      id: "active-days",
      label: "Active days",
      value: activeDays,
      unit: "days",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "UTC days with at least 1 recorded LeetCode submission.",
    },
    {
      id: "longest-streak",
      label: "Longest streak",
      value: longestStreak,
      unit: "days",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "Longest consecutive active UTC day run.",
    },
    {
      id: "current-streak",
      label: "Current streak",
      value: currentStreak,
      unit: "days",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "Active UTC day run ending on the latest covered date.",
    },
    {
      id: "consistency",
      label: "Year consistency",
      value: consistency,
      unit: "%",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "Percentage of eligible UTC days with submissions.",
    },
    {
      id: "favorite-weekday",
      label: "Favorite weekday",
      value:
        totalSubmissions > 0 ? WEEKDAY_NAMES[favoriteWeekdayIdx] : "Quiet",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "UTC weekday with the highest submission count.",
    },
    {
      id: "busiest-month",
      label: "Busiest month",
      value: totalSubmissions > 0 ? MONTH_NAMES[busiestMonthIdx] : "Quiet",
      coverage: "complete",
      source: "User-uploaded LeetCode archive",
      definition: "UTC month with the highest submission count.",
    },
  ]

  const hasDifficulty =
    archive.easySolved !== undefined ||
    archive.mediumSolved !== undefined ||
    archive.hardSolved !== undefined

  const scenes: Scene[] = [
    {
      id: "intro",
      kind: "hero",
      title: `${archive.displayName || archive.username}'s ${year} on LeetCode`,
      subtitle: "Local archive import (UTC)",
    },
    {
      id: "total-submissions",
      kind: "metric",
      title: "Problem solving momentum",
      subtitle: "Submissions recorded in your uploaded archive",
      metricIds: ["annual-contributions"],
    },
    {
      id: "heatmap",
      kind: "heatmap",
      title: "Every day accounted for",
      subtitle: `${activeDays} active days across ${year}`,
      seriesId: "daily",
    },
    {
      id: "monthly",
      kind: "chart",
      title: "Monthly rhythm",
      subtitle: `Peaked in ${MONTH_NAMES[busiestMonthIdx]}`,
      seriesId: "monthly",
    },
  ]

  if (hasDifficulty) {
    scenes.push({
      id: "difficulty",
      kind: "breakdown",
      title: "Difficulty mix",
      subtitle: "Solved problems reported in your archive",
      items: [
        { label: "Easy", value: archive.easySolved ?? 0, unit: "solved", coverage: "complete" },
        { label: "Medium", value: archive.mediumSolved ?? 0, unit: "solved", coverage: "complete" },
        { label: "Hard", value: archive.hardSolved ?? 0, unit: "solved", coverage: "complete" },
      ],
    })
  }

  scenes.push(
    {
      id: "streak-message",
      kind: "message",
      title:
        longestStreak > 0
          ? `${longestStreak}-day longest streak`
          : "Ready for your next streak",
      description: `${consistency}% consistency across ${eligibleDays} eligible UTC days.`,
    },
    {
      id: "summary",
      kind: "summary",
      title: `Your ${year} LeetCode Yearbits`,
      subtitle: "Parsed 100% locally in your browser",
      metricIds: ["annual-contributions", "active-days", "longest-streak"],
    }
  )

  return recapSchema.parse({
    schemaVersion: 1,
    algorithmVersion: "2026.1.0",
    platform: "leetcode",
    profile: {
      id: `lc-${archive.username.toLowerCase()}`,
      username: archive.username,
      displayName: archive.displayName || archive.username,
      profileUrl: `https://leetcode.com/u/${encodeURIComponent(archive.username)}/`,
    },
    period: {
      year,
      start: window.start,
      endExclusive: window.endExclusive,
      asOf: window.asOf,
      timezone: "UTC",
      isYearToDate: window.isYearToDate,
    },
    coverage: "complete",
    generatedAt: now.toISOString(),
    metrics,
    series: {
      daily: {
        label: "Daily LeetCode submissions (UTC)",
        unit: "submissions",
        points: dailyPoints,
      },
      monthly: {
        label: "Monthly LeetCode submissions (UTC)",
        unit: "submissions",
        points: monthlyPoints,
      },
    },
    warnings: [],
    scenes,
  })
}

