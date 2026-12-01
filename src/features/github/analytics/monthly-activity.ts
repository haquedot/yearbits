import type { NormalizedContributionDay } from "@/features/github/domain/github.types"
import type { Coverage, Metric, SeriesPoint } from "@/features/wrapped"

const MONTH_LABELS = [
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

const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

export interface MonthlyBucket {
  monthKey: string
  label: string
  total: number | null
  observedDays: number
  isFutureOnly: boolean
}

export interface MonthlyActivityResult {
  months: MonthlyBucket[]
  monthlySeriesPoints: SeriesPoint[]
  busiestMonth: { monthKey: string; label: string; count: number } | null
  busiestDay: { date: string; count: number } | null
  favoriteWeekday: { weekday: string; count: number } | null
}

/**
 * Computes monthly contribution totals, busiest month/day, and favorite weekday
 * with deterministic earliest-wins tie breaking.
 */
export function analyzeMonthlyActivity(
  days: readonly NormalizedContributionDay[],
  year: number
): MonthlyActivityResult {
  const monthAccumulators = Array.from({ length: 12 }, (_, index) => {
    const monthNumber = String(index + 1).padStart(2, "0")
    return {
      monthKey: `${year}-${monthNumber}`,
      label: MONTH_LABELS[index] ?? monthNumber,
      sum: 0,
      observedDays: 0,
      hasFuture: false,
      hasUnknown: false,
    }
  })

  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0]
  let busiestDay: { date: string; count: number } | null = null

  for (const day of days) {
    const monthIndex = Number(day.date.slice(5, 7)) - 1
    const bucket = monthAccumulators[monthIndex]
    if (!bucket) {
      continue
    }

    if (day.status === "observed" && day.count !== null) {
      bucket.observedDays += 1
      bucket.sum += day.count

      const weekdayIdx = new Date(`${day.date}T00:00:00.000Z`).getUTCDay()
      weekdayTotals[weekdayIdx] = (weekdayTotals[weekdayIdx] ?? 0) + day.count

      if (
        day.count > 0 &&
        (busiestDay === null || day.count > busiestDay.count)
      ) {
        busiestDay = { date: day.date, count: day.count }
      }
    } else if (day.status === "future") {
      bucket.hasFuture = true
    } else {
      bucket.hasUnknown = true
    }
  }

  const months: MonthlyBucket[] = monthAccumulators.map((acc) => {
    const isFutureOnly = acc.observedDays === 0 && acc.hasFuture
    const total = acc.observedDays > 0 ? acc.sum : null
    return {
      monthKey: acc.monthKey,
      label: acc.label,
      total,
      observedDays: acc.observedDays,
      isFutureOnly,
    }
  })

  const monthlySeriesPoints: SeriesPoint[] = months.map((m) => ({
    x: m.label,
    y: m.total,
    label:
      m.total === null
        ? m.isFutureOnly
          ? `${m.label} ${year}: upcoming`
          : `${m.label} ${year}: unavailable`
        : `${m.label} ${year}: ${m.total} contributions`,
  }))

  let busiestMonth: { monthKey: string; label: string; count: number } | null =
    null
  for (const m of months) {
    if (
      m.total !== null &&
      m.total > 0 &&
      (busiestMonth === null || m.total > busiestMonth.count)
    ) {
      busiestMonth = {
        monthKey: m.monthKey,
        label: m.label,
        count: m.total,
      }
    }
  }

  let favoriteWeekday: { weekday: string; count: number } | null = null
  for (let i = 0; i < weekdayTotals.length; i += 1) {
    const count = weekdayTotals[i] ?? 0
    if (
      count > 0 &&
      (favoriteWeekday === null || count > favoriteWeekday.count)
    ) {
      favoriteWeekday = {
        weekday: WEEKDAY_LABELS[i] ?? "Sunday",
        count,
      }
    }
  }

  return {
    months,
    monthlySeriesPoints,
    busiestMonth,
    busiestDay,
    favoriteWeekday,
  }
}

export function buildMonthlyMetrics(
  result: MonthlyActivityResult,
  coverage: Coverage,
  isPreAccountYear: boolean
): Metric[] {
  const metricCoverage: Coverage = isPreAccountYear ? "unavailable" : coverage

  return [
    {
      id: "busiest-month",
      label: "Busiest month",
      value: result.busiestMonth ? result.busiestMonth.label : null,
      coverage: result.busiestMonth ? metricCoverage : "unavailable",
      source: "github.contributionCalendar.weeks",
      definition:
        "Month with the highest observed contribution count (earliest month breaks ties).",
    },
    {
      id: "busiest-month-count",
      label: "Busiest month total",
      value: result.busiestMonth ? result.busiestMonth.count : null,
      unit: "contributions",
      coverage: result.busiestMonth ? metricCoverage : "unavailable",
      source: "github.contributionCalendar.weeks",
      definition: "Total contributions recorded during the busiest month.",
    },
    {
      id: "busiest-day",
      label: "Busiest day",
      value: result.busiestDay ? result.busiestDay.date : null,
      coverage: result.busiestDay ? metricCoverage : "unavailable",
      source: "github.contributionCalendar.weeks",
      definition:
        "Single UTC day with the highest observed contribution count (earliest date breaks ties).",
    },
    {
      id: "busiest-day-count",
      label: "Busiest day total",
      value: result.busiestDay ? result.busiestDay.count : null,
      unit: "contributions",
      coverage: result.busiestDay ? metricCoverage : "unavailable",
      source: "github.contributionCalendar.weeks",
      definition: "Contributions recorded on the busiest UTC day.",
    },
    {
      id: "favorite-weekday",
      label: "Favorite weekday",
      value: result.favoriteWeekday ? result.favoriteWeekday.weekday : null,
      coverage: result.favoriteWeekday ? metricCoverage : "unavailable",
      source: "github.contributionCalendar.weeks",
      definition:
        "Weekday with the greatest total observed contributions (not average productivity).",
    },
  ]
}

