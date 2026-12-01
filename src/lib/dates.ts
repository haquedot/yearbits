import { DEFAULT_TIMEZONE, MIN_SUPPORTED_YEAR } from "@/config/app"

export interface UtcPeriod {
  year: number
  start: string
  endExclusive: string
  asOf: string
  timezone: typeof DEFAULT_TIMEZONE
  isYearToDate: boolean
}

/**
 * Returns the current UTC calendar year for the provided clock.
 */
export function getCurrentUtcYear(now: Date = new Date()): number {
  return now.getUTCFullYear()
}

/**
 * Returns inclusive min/max supported calendar years in UTC.
 */
export function getSupportedYearBounds(
  now: Date = new Date(),
  minYear: number = MIN_SUPPORTED_YEAR
): { min: number; max: number } {
  const currentYear = getCurrentUtcYear(now)
  return {
    min: Math.min(minYear, currentYear),
    max: currentYear,
  }
}

/**
 * Checks whether a year is an integer within the supported UTC bounds.
 */
export function isSupportedYear(
  year: number,
  now: Date = new Date(),
  minYear: number = MIN_SUPPORTED_YEAR
): boolean {
  if (!Number.isInteger(year)) {
    return false
  }
  const bounds = getSupportedYearBounds(now, minYear)
  return year >= bounds.min && year <= bounds.max
}

/**
 * Checks whether a Gregorian calendar year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/**
 * Formats a Date as YYYY-MM-DD in UTC.
 */
export function formatUtcDate(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * Builds a deterministic UTC period from Jan 1 to end-exclusive Jan 1 (or current timestamp for YTD).
 */
export function buildUtcYearPeriod(
  year: number,
  now: Date = new Date()
): UtcPeriod {
  if (!Number.isInteger(year) || year < 1970 || year > 9999) {
    throw new RangeError(`Invalid calendar year: ${String(year)}`)
  }

  const currentYear = getCurrentUtcYear(now)
  const startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0))
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0, 0))
  const isYearToDate = year === currentYear
  const effectiveEnd =
    isYearToDate && now.getTime() < nextYearStart.getTime()
      ? now
      : nextYearStart

  const asOfDate =
    effectiveEnd.getTime() < startDate.getTime() ? startDate : effectiveEnd

  return {
    year,
    start: startDate.toISOString(),
    endExclusive: nextYearStart.toISOString(),
    asOf: asOfDate.toISOString(),
    timezone: DEFAULT_TIMEZONE,
    isYearToDate,
  }
}

/**
 * Converts an end-exclusive ISO timestamp to an inclusive millisecond timestamp for upstream APIs.
 */
export function toInclusiveUtcTimestamp(endExclusiveIso: string): string {
  const ms = Date.parse(endExclusiveIso)
  if (Number.isNaN(ms)) {
    throw new RangeError(`Invalid ISO timestamp: ${endExclusiveIso}`)
  }
  return new Date(ms - 1).toISOString()
}

/**
 * Enumerates YYYY-MM-DD strings in UTC from startDate (inclusive) to endExclusiveDate (exclusive).
 */
export function enumerateUtcDays(
  startDate: string,
  endExclusiveDate: string
): string[] {
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`)
  const endMs = Date.parse(`${endExclusiveDate}T00:00:00.000Z`)
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return []
  }

  const days: string[] = []
  const oneDayMs = 86_400_000
  for (let cursor = startMs; cursor < endMs; cursor += oneDayMs) {
    days.push(formatUtcDate(new Date(cursor)))
  }
  return days
}

