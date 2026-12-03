import { describe, expect, it } from "vitest"

import {
  buildUtcYearPeriod,
  enumerateUtcDays,
  formatUtcDate,
  getCurrentUtcYear,
  getSupportedYearBounds,
  isLeapYear,
  isSupportedYear,
  toInclusiveUtcTimestamp,
} from "@/lib/dates"
import { formatHour12, formatHourShort12 } from "@/lib/timezone"

describe("UTC date utilities", () => {
  it("resolves current UTC year and supported bounds deterministically", () => {
    const clock = new Date("2026-12-01T20:00:00.000Z")
    expect(getCurrentUtcYear(clock)).toBe(2026)
    expect(getSupportedYearBounds(clock, 2008)).toEqual({
      min: 2008,
      max: 2026,
    })
    expect(isSupportedYear(2008, clock)).toBe(true)
    expect(isSupportedYear(2026, clock)).toBe(true)
    expect(isSupportedYear(2007, clock)).toBe(false)
    expect(isSupportedYear(2027, clock)).toBe(false)
    expect(isSupportedYear(2024.5, clock)).toBe(false)
  })

  it("identifies leap years accurately", () => {
    expect(isLeapYear(2024)).toBe(true)
    expect(isLeapYear(2000)).toBe(true)
    expect(isLeapYear(1900)).toBe(false)
    expect(isLeapYear(2025)).toBe(false)
  })

  it("builds full historical and year-to-date UTC periods", () => {
    const clock = new Date("2026-06-15T12:34:56.789Z")

    const historical = buildUtcYearPeriod(2024, clock)
    expect(historical).toEqual({
      year: 2024,
      start: "2024-01-01T00:00:00.000Z",
      endExclusive: "2025-01-01T00:00:00.000Z",
      asOf: "2025-01-01T00:00:00.000Z",
      timezone: "UTC",
      isYearToDate: false,
    })

    const ytd = buildUtcYearPeriod(2026, clock)
    expect(ytd).toEqual({
      year: 2026,
      start: "2026-01-01T00:00:00.000Z",
      endExclusive: "2027-01-01T00:00:00.000Z",
      asOf: "2026-06-15T12:34:56.789Z",
      timezone: "UTC",
      isYearToDate: true,
    })
  })

  it("converts end-exclusive timestamps to inclusive minus 1ms", () => {
    expect(toInclusiveUtcTimestamp("2025-01-01T00:00:00.000Z")).toBe(
      "2024-12-31T23:59:59.999Z"
    )
  })

  it("enumerates 366 days for leap years and 365 for standard years", () => {
    const leapDays = enumerateUtcDays("2024-01-01", "2025-01-01")
    expect(leapDays).toHaveLength(366)
    expect(leapDays).toContain("2024-02-29")

    const standardDays = enumerateUtcDays("2025-01-01", "2026-01-01")
    expect(standardDays).toHaveLength(365)
    expect(formatUtcDate(new Date("2025-03-01T00:00:00.000Z"))).toBe(
      "2025-03-01"
    )
  })

  it("formats hours in 12-hour am/pm clock", () => {
    expect(formatHour12(0)).toBe("12:00 AM")
    expect(formatHour12(9)).toBe("9:00 AM")
    expect(formatHour12(12)).toBe("12:00 PM")
    expect(formatHour12(22)).toBe("10:00 PM")
    expect(formatHourShort12(0)).toBe("12a")
    expect(formatHourShort12(15)).toBe("3p")
  })
})

