import { describe, expect, it } from "vitest"

import {
  getEnabledPlatforms,
  isPlatformEnabled,
  PLATFORMS,
  validateRecap,
} from "@/features/wrapped"

describe("Wrapped contracts and platform registry metadata", () => {
  it("exposes GitHub and LeetCode as enabled", () => {
    const enabled = getEnabledPlatforms()
    expect(enabled.map((p) => p.id)).toEqual(["github", "leetcode"])
    expect(isPlatformEnabled("github")).toBe(true)
    expect(isPlatformEnabled("leetcode")).toBe(true)
    expect(isPlatformEnabled("linkedin")).toBe(false)
    expect(isPlatformEnabled("linkedin")).toBe(false)
    expect(isPlatformEnabled("twitter")).toBe(false)
    expect(isPlatformEnabled("instagram")).toBe(false)
    expect(PLATFORMS).toHaveLength(5)
  })

  it("validates all generic scene variants in Recap schema", () => {
    const recap = validateRecap({
      schemaVersion: 1,
      algorithmVersion: "2026.1.0",
      platform: "github",
      profile: {
        id: "user-1",
        username: "octocat",
        displayName: "The Octocat",
        profileUrl: "https://github.com/octocat",
      },
      period: {
        year: 2025,
        start: "2025-01-01T00:00:00.000Z",
        endExclusive: "2026-01-01T00:00:00.000Z",
        asOf: "2026-01-01T00:00:00.000Z",
        timezone: "UTC",
        isYearToDate: false,
      },
      coverage: "complete",
      generatedAt: "2026-01-02T00:00:00.000Z",
      metrics: [
        {
          id: "total",
          label: "Annual contributions",
          value: 42,
          coverage: "complete",
          source: "test",
          definition: "Test metric",
        },
      ],
      series: {
        daily: {
          label: "Daily",
          points: [
            { x: "2025-01-01", y: 0, level: 0 },
            { x: "2025-01-02", y: null, level: "unknown" },
          ],
        },
      },
      scenes: [
        { id: "s1", kind: "hero", title: "Welcome" },
        { id: "s2", kind: "metric", title: "Impact", metricIds: ["total"] },
        { id: "s3", kind: "chart", title: "Peak", seriesId: "daily" },
        { id: "s4", kind: "heatmap", title: "Calendar", seriesId: "daily" },
        {
          id: "s5",
          kind: "breakdown",
          title: "Mix",
          items: [{ label: "Core", value: 42, coverage: "complete" }],
        },
        {
          id: "s6",
          kind: "message",
          title: "Note",
          description: "Complete coverage",
        },
        { id: "s7", kind: "summary", title: "Finale", metricIds: ["total"] },
      ],
      warnings: [],
    })

    expect(recap.scenes).toHaveLength(7)
    expect(() => JSON.stringify(recap)).not.toThrow()
  })
})

