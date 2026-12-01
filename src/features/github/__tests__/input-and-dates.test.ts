import { describe, expect, it } from "vitest"

import { parseGitHubUsernameInput } from "@/features/github"
import {
  buildUtcYearPeriod,
  parseSupportedYear,
  resolveAccountPeriodEligibility,
} from "@/lib/dates"

describe("GitHub input parsing and UTC period eligibility", () => {
  it("accepts valid GitHub usernames and canonical HTTPS profile URLs", () => {
    expect(parseGitHubUsernameInput("  OctoCat  ")).toEqual({
      lookupLogin: "OctoCat",
      normalizedUsername: "octocat",
      source: "username",
    })

    expect(
      parseGitHubUsernameInput("https://github.com/Haquedot/")
    ).toEqual({
      lookupLogin: "Haquedot",
      normalizedUsername: "haquedot",
      source: "url",
    })

    expect(parseGitHubUsernameInput("a-b-1")).toMatchObject({
      normalizedUsername: "a-b-1",
      source: "username",
    })
  })

  it("rejects repository URLs, other hosts, non-HTTPS URLs, and invalid usernames", () => {
    const invalidInputs = [
      "",
      "   ",
      "-octocat",
      "octocat-",
      "octo--cat",
      "a".repeat(40),
      "octo cat",
      "http://github.com/octocat",
      "https://gitlab.com/octocat",
      "https://gist.github.com/octocat",
      "https://github.com/octocat/yearbits",
      "https://github.com/octocat?tab=repositories",
      "https://github.com/octocat#bio",
      "https://github.com/settings",
      "https://github.com/",
      "https://example.com/user",
    ]

    for (const input of invalidInputs) {
      expect(() => parseGitHubUsernameInput(input)).toThrow()
    }
  })

  it("validates supported UTC years and rejects future or malformed values", () => {
    const clock = new Date("2026-12-01T10:00:00.000Z")

    expect(parseSupportedYear("2026", clock)).toBe(2026)
    expect(parseSupportedYear("2008", clock)).toBe(2008)
    expect(() => parseSupportedYear("2027", clock)).toThrow()
    expect(() => parseSupportedYear("2007", clock)).toThrow()
    expect(() => parseSupportedYear("2025.5", clock)).toThrow()
    expect(() => parseSupportedYear("2025abc", clock)).toThrow()
  })

  it("computes pre-account, mid-year account creation, and YTD UTC eligibility", () => {
    const clock = new Date("2026-06-15T12:00:00.000Z")
    const createdAt = "2024-03-10T18:30:00.000Z"

    const preAccount = resolveAccountPeriodEligibility(
      buildUtcYearPeriod(2023, clock),
      createdAt
    )
    expect(preAccount.isPreAccountYear).toBe(true)
    expect(preAccount.eligibleElapsedDays).toBe(0)

    const createdYear = resolveAccountPeriodEligibility(
      buildUtcYearPeriod(2024, clock),
      createdAt
    )
    expect(createdYear.isPreAccountYear).toBe(false)
    expect(createdYear.eligibleStartDate).toBe("2024-03-10")
    expect(createdYear.eligibleEndExclusiveDate).toBe("2025-01-01")
    // 2024 is a leap year: Mar 10..Dec 31 inclusive = 22 + 30+31+30+31+31+30+31+30+31 = 297 days
    expect(createdYear.eligibleElapsedDays).toBe(297)

    const ytd = resolveAccountPeriodEligibility(
      buildUtcYearPeriod(2026, clock),
      createdAt
    )
    expect(ytd.eligibleStartDate).toBe("2026-01-01")
    expect(ytd.asOfDate).toBe("2026-06-15")
    expect(ytd.eligibleEndExclusiveDate).toBe("2026-06-16")
  })
})

