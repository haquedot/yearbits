import { DEFAULT_TIMEZONE, MIN_SUPPORTED_YEAR } from "@/config/app"
import { AppError } from "@/lib/errors"

export interface UtcPeriod {
  year: number
  start: string
  endExclusive: string
  asOf: string
  timezone: typeof DEFAULT_TIMEZONE
  isYearToDate: boolean
}

export interface AccountPeriodEligibility {
  isPreAccountYear: boolean
  accountCreatedDate: string
  accountCreatedYear: number
  eligibleStartDate: string | null
  eligibleEndExclusiveDate: string | null
  asOfDate: string
  eligibleElapsedDays: number
}

const ONE_DAY_MS = 86_400_000
const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/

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
 * Strictly parses a calendar year parameter and validates it against UTC bounds.
 */
export function parseSupportedYear(
  rawYear: string | number,
  now: Date = new Date(),
  minYear: number = MIN_SUPPORTED_YEAR
): number {
  let parsed: number
  if (typeof rawYear === "number") {
    parsed = rawYear
  } else {
    const trimmed = rawYear.trim()
    if (!/^\d{4}$/.test(trimmed)) {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "Year must be a 4-digit calendar year.",
      })
    }
    parsed = Number(trimmed)
  }

  if (!Number.isInteger(parsed)) {
    throw new AppError({
      code: "INVALID_INPUT",
      message: "Year must be a valid integer calendar year.",
    })
  }

  const bounds = getSupportedYearBounds(now, minYear)
  if (parsed < bounds.min || parsed > bounds.max) {
    throw new AppError({
      code: "UNSUPPORTED_YEAR",
      message: `Year ${parsed} is outside the supported UTC range (${bounds.min}–${bounds.max}).`,
    })
  }

  return parsed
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
 * Adds deltaDays (positive or negative) to a YYYY-MM-DD UTC date string.
 */
export function addUtcDays(dateStr: string, deltaDays: number): string {
  if (!ISO_DATE_ONLY_REGEX.test(dateStr)) {
    throw new RangeError(`Invalid YYYY-MM-DD date string: ${dateStr}`)
  }
  const ms = Date.parse(`${dateStr}T00:00:00.000Z`)
  if (Number.isNaN(ms)) {
    throw new RangeError(`Invalid UTC date string: ${dateStr}`)
  }
  return formatUtcDate(new Date(ms + deltaDays * ONE_DAY_MS))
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
 * Resolves account creation eligibility and elapsed UTC day bounds for a calendar year.
 */
export function resolveAccountPeriodEligibility(
  period: UtcPeriod,
  accountCreatedAtIso: string
): AccountPeriodEligibility {
  const createdMs = Date.parse(accountCreatedAtIso)
  if (Number.isNaN(createdMs)) {
    throw new RangeError(`Invalid account createdAt timestamp: ${accountCreatedAtIso}`)
  }
  const createdDateObj = new Date(createdMs)
  const accountCreatedDate = formatUtcDate(createdDateObj)
  const accountCreatedYear = createdDateObj.getUTCFullYear()

  const yearStartDate = `${period.year}-01-01`
  const nextYearStartDate = `${period.year + 1}-01-01`
  const asOfDate = period.isYearToDate
    ? formatUtcDate(new Date(Date.parse(period.asOf)))
    : `${period.year}-12-31`

  if (period.year < accountCreatedYear) {
    return {
      isPreAccountYear: true,
      accountCreatedDate,
      accountCreatedYear,
      eligibleStartDate: null,
      eligibleEndExclusiveDate: null,
      asOfDate,
      eligibleElapsedDays: 0,
    }
  }

  const eligibleStartDate =
    accountCreatedDate > yearStartDate ? accountCreatedDate : yearStartDate
  const eligibleEndExclusiveDate = period.isYearToDate
    ? addUtcDays(asOfDate, 1)
    : nextYearStartDate

  const startMs = Date.parse(`${eligibleStartDate}T00:00:00.000Z`)
  const endMs = Date.parse(`${eligibleEndExclusiveDate}T00:00:00.000Z`)
  const eligibleElapsedDays =
    endMs > startMs ? Math.round((endMs - startMs) / ONE_DAY_MS) : 0

  return {
    isPreAccountYear: false,
    accountCreatedDate,
    accountCreatedYear,
    eligibleStartDate,
    eligibleEndExclusiveDate,
    asOfDate,
    eligibleElapsedDays,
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
  for (let cursor = startMs; cursor < endMs; cursor += ONE_DAY_MS) {
    days.push(formatUtcDate(new Date(cursor)))
  }
  return days
}
