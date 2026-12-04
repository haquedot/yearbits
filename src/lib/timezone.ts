import { DEFAULT_TIMEZONE } from "@/config/app"

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

export type CodingTimeCategoryId =
  | "early-morning"
  | "morning"
  | "afternoon"
  | "evening"
  | "night"
  | "late-night"

export interface CodingTimeCategoryMeta {
  id: CodingTimeCategoryId
  label: string
  hourRange: string
}

export const CODING_TIME_CATEGORIES: readonly CodingTimeCategoryMeta[] = [
  { id: "early-morning", label: "Early Morning", hourRange: "5:00 AM–8:59 AM" },
  { id: "morning", label: "Morning", hourRange: "9:00 AM–11:59 AM" },
  { id: "afternoon", label: "Afternoon", hourRange: "12:00 PM–4:59 PM" },
  { id: "evening", label: "Evening", hourRange: "5:00 PM–8:59 PM" },
  { id: "night", label: "Night", hourRange: "9:00 PM–11:59 PM" },
  { id: "late-night", label: "Late Night", hourRange: "12:00 AM–4:59 AM" },
] as const

export const COMMON_IANA_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const

const SHORT_WEEKDAY_TO_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

/**
 * Checks whether a candidate string is a valid IANA time zone identifier.
 */
export function isValidIanaTimezone(timeZone: string): boolean {
  const trimmed = timeZone.trim()
  if (!trimmed) {
    return false
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed })
    return true
  } catch {
    return false
  }
}

/**
 * Normalizes a requested IANA time zone, falling back safely to UTC.
 */
export function normalizeTimezone(
  timeZone?: string | null,
  fallback: string = DEFAULT_TIMEZONE
): string {
  if (timeZone && isValidIanaTimezone(timeZone)) {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone.trim(),
    }).resolvedOptions().timeZone
  }
  return isValidIanaTimezone(fallback) ? fallback : DEFAULT_TIMEZONE
}

/**
 * Detects the current runtime IANA time zone (browser local or Node host), defaulting to UTC.
 */
export function getBrowserLocalTimezone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone
    return normalizeTimezone(resolved, DEFAULT_TIMEZONE)
  } catch {
    return DEFAULT_TIMEZONE
  }
}

/**
 * Maps a 0–23 local hour to the deterministic coding time category from Enhancement Spec §4.7.
 */
export function getCodingTimeCategory(hour: number): CodingTimeCategoryId {
  const normalizedHour = ((Math.trunc(hour) % 24) + 24) % 24
  if (normalizedHour >= 5 && normalizedHour <= 8) {
    return "early-morning"
  }
  if (normalizedHour >= 9 && normalizedHour <= 11) {
    return "morning"
  }
  if (normalizedHour >= 12 && normalizedHour <= 16) {
    return "afternoon"
  }
  if (normalizedHour >= 17 && normalizedHour <= 20) {
    return "evening"
  }
  if (normalizedHour >= 21 && normalizedHour <= 23) {
    return "night"
  }
  return "late-night"
}

export interface ZonedWeekdayHour {
  weekdayIndex: number
  weekday: string
  hour: number
}

function buildFormatter(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  })
}

function extractPartsWithFormatter(
  isoTimestamp: string,
  formatter: Intl.DateTimeFormat
): ZonedWeekdayHour | null {
  const epochMs = Date.parse(isoTimestamp)
  if (Number.isNaN(epochMs)) {
    return null
  }
  const parts = formatter.formatToParts(new Date(epochMs))
  const weekdayPart = parts.find((part) => part.type === "weekday")?.value
  const hourPart = parts.find((part) => part.type === "hour")?.value
  if (!weekdayPart || hourPart === undefined) {
    return null
  }
  const weekdayIndex = SHORT_WEEKDAY_TO_INDEX[weekdayPart]
  const parsedHour = Number(hourPart)
  if (weekdayIndex === undefined || !Number.isInteger(parsedHour)) {
    return null
  }
  const hour = parsedHour === 24 ? 0 : parsedHour
  return {
    weekdayIndex,
    weekday: WEEKDAY_NAMES[weekdayIndex] ?? "Sunday",
    hour,
  }
}

/**
 * Extracts DST-aware weekday (0=Sunday..6=Saturday) and hour (0..23) in the specified IANA time zone.
 */
export function extractZonedWeekdayAndHour(
  isoTimestamp: string,
  timeZone: string = DEFAULT_TIMEZONE
): ZonedWeekdayHour | null {
  const normalizedTz = normalizeTimezone(timeZone)
  return extractPartsWithFormatter(isoTimestamp, buildFormatter(normalizedTz))
}

export interface HourDistributionBucket {
  hour: number
  label: string
  count: number
  percentage: number
}

export interface WeekdayDistributionBucket {
  weekdayIndex: number
  weekday: string
  count: number
  percentage: number
}

export interface TimeOfDayBucket {
  id: CodingTimeCategoryId
  label: string
  hourRange: string
  count: number
  percentage: number
}

export interface RebucketedCommitTimeResult {
  timezone: string
  sampleCount: number
  invalidTimestampCount: number
  weekdayDistribution: WeekdayDistributionBucket[]
  hourDistribution: HourDistributionBucket[]
  dayHourMatrix: number[][]
  timeOfDayBreakdown: TimeOfDayBucket[]
  weekdayVsWeekend: {
    weekdayCount: number
    weekendCount: number
    weekdayPercent: number
    weekendPercent: number
  }
  mostActiveWeekday: {
    weekdayIndex: number
    weekday: string
    count: number
  } | null
  mostActiveHour: {
    hour: number
    label: string
    count: number
  } | null
  peakWindow: {
    startHour: number
    endHour: number
    label: string
    count: number
  } | null
}

function roundPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) {
    return 0
  }
  return Number(((numerator / denominator) * 100).toFixed(1))
}

/** Formats a 0–23 hour in 12-hour clock with AM/PM (e.g., 10:00 PM). */
export function formatHour12(hour: number): string {
  const normalized = ((Math.trunc(hour) % 24) + 24) % 24
  const period = normalized >= 12 ? "PM" : "AM"
  const hour12 = normalized % 12 || 12
  return `${hour12}:00 ${period}`
}

/** Formats a compact 12-hour axis label (e.g., 12a, 1p, 10p). */
export function formatHourShort12(hour: number): string {
  const normalized = ((Math.trunc(hour) % 24) + 24) % 24
  const suffix = normalized >= 12 ? "p" : "a"
  const hour12 = normalized % 12 || 12
  return `${hour12}${suffix}`
}

/** Formats a 3-hour range in 12-hour AM/PM format. */
export function formatHourRange12(startHour: number, endHour: number): string {
  const startNorm = ((Math.trunc(startHour) % 24) + 24) % 24
  const endNorm = ((Math.trunc(endHour) % 24) + 24) % 24
  const startPeriod = startNorm >= 12 ? "PM" : "AM"
  const endPeriod = endNorm >= 12 ? "PM" : "AM"
  const s12 = startNorm % 12 || 12
  const e12 = endNorm % 12 || 12
  return `${s12}:00 ${startPeriod}–${e12}:59 ${endPeriod}`
}

/** Formats a timestamp or Date in local system/requested timezone with 12-hour AM/PM time. */
export function formatLocalDateTimeAmPm(
  value: string | Date,
  timeZone?: string
): string {
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) {
    return typeof value === "string" ? value : ""
  }
  const zone = timeZone ? normalizeTimezone(timeZone) : getBrowserLocalTimezone()
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)
}

/** Formats time only in 12-hour AM/PM format (e.g., 4:57 PM). */
export function formatLocalTimeAmPm(
  value: string | Date = new Date(),
  timeZone?: string
): string {
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) {
    return ""
  }
  const zone = timeZone ? normalizeTimezone(timeZone) : getBrowserLocalTimezone()
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)
}

function formatHourLabel(hour: number): string {
  return formatHour12(hour)
}

/**
 * Pure DST-aware commit timestamp bucketing across weekdays, hours, 7x24 matrix,
 * 3-hour peak windows, weekday/weekend split, and deterministic time-of-day categories.
 */
export function rebucketTimestampsByTimezone(
  timestamps: readonly string[],
  requestedTimezone: string = DEFAULT_TIMEZONE
): RebucketedCommitTimeResult {
  const timezone = normalizeTimezone(requestedTimezone)
  const formatter = buildFormatter(timezone)

  const weekdayCounts = new Array<number>(7).fill(0)
  const hourCounts = new Array<number>(24).fill(0)
  const dayHourMatrix = Array.from({ length: 7 }, () =>
    new Array<number>(24).fill(0)
  )
  const categoryCounts: Record<CodingTimeCategoryId, number> = {
    "early-morning": 0,
    morning: 0,
    afternoon: 0,
    evening: 0,
    night: 0,
    "late-night": 0,
  }

  let sampleCount = 0
  let invalidTimestampCount = 0
  let weekdayCount = 0
  let weekendCount = 0

  for (const ts of timestamps) {
    const extracted = extractPartsWithFormatter(ts, formatter)
    if (!extracted) {
      invalidTimestampCount += 1
      continue
    }

    sampleCount += 1
    weekdayCounts[extracted.weekdayIndex] =
      (weekdayCounts[extracted.weekdayIndex] ?? 0) + 1
    hourCounts[extracted.hour] = (hourCounts[extracted.hour] ?? 0) + 1
    const matrixRow = dayHourMatrix[extracted.weekdayIndex]
    if (matrixRow) {
      matrixRow[extracted.hour] = (matrixRow[extracted.hour] ?? 0) + 1
    }

    const cat = getCodingTimeCategory(extracted.hour)
    categoryCounts[cat] += 1

    if (extracted.weekdayIndex === 0 || extracted.weekdayIndex === 6) {
      weekendCount += 1
    } else {
      weekdayCount += 1
    }
  }

  const weekdayDistribution: WeekdayDistributionBucket[] = weekdayCounts.map(
    (count, weekdayIndex) => ({
      weekdayIndex,
      weekday: WEEKDAY_NAMES[weekdayIndex] ?? "Sunday",
      count,
      percentage: roundPercent(count, sampleCount),
    })
  )

  const hourDistribution: HourDistributionBucket[] = hourCounts.map(
    (count, hour) => ({
      hour,
      label: formatHourLabel(hour),
      count,
      percentage: roundPercent(count, sampleCount),
    })
  )

  const timeOfDayBreakdown: TimeOfDayBucket[] = CODING_TIME_CATEGORIES.map(
    (meta) => ({
      id: meta.id,
      label: meta.label,
      hourRange: meta.hourRange,
      count: categoryCounts[meta.id],
      percentage: roundPercent(categoryCounts[meta.id], sampleCount),
    })
  )

  let mostActiveWeekday: RebucketedCommitTimeResult["mostActiveWeekday"] = null
  for (const bucket of weekdayDistribution) {
    if (
      bucket.count > 0 &&
      (mostActiveWeekday === null || bucket.count > mostActiveWeekday.count)
    ) {
      mostActiveWeekday = {
        weekdayIndex: bucket.weekdayIndex,
        weekday: bucket.weekday,
        count: bucket.count,
      }
    }
  }

  let mostActiveHour: RebucketedCommitTimeResult["mostActiveHour"] = null
  for (const bucket of hourDistribution) {
    if (
      bucket.count > 0 &&
      (mostActiveHour === null || bucket.count > mostActiveHour.count)
    ) {
      mostActiveHour = {
        hour: bucket.hour,
        label: bucket.label,
        count: bucket.count,
      }
    }
  }

  let peakWindow: RebucketedCommitTimeResult["peakWindow"] = null
  if (sampleCount > 0) {
    for (let startHour = 0; startHour < 24; startHour += 1) {
      const sum =
        (hourCounts[startHour] ?? 0) +
        (hourCounts[(startHour + 1) % 24] ?? 0) +
        (hourCounts[(startHour + 2) % 24] ?? 0)

      if (sum > 0 && (peakWindow === null || sum > peakWindow.count)) {
        const endHour = (startHour + 2) % 24
        peakWindow = {
          startHour,
          endHour,
          label: formatHourRange12(startHour, endHour),
          count: sum,
        }
      }
    }
  }

  return {
    timezone,
    sampleCount,
    invalidTimestampCount,
    weekdayDistribution,
    hourDistribution,
    dayHourMatrix,
    timeOfDayBreakdown,
    weekdayVsWeekend: {
      weekdayCount,
      weekendCount,
      weekdayPercent: roundPercent(weekdayCount, sampleCount),
      weekendPercent: roundPercent(weekendCount, sampleCount),
    },
    mostActiveWeekday,
    mostActiveHour,
    peakWindow,
  }
}

