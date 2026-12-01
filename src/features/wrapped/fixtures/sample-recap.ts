import { ALGORITHM_VERSION, SCHEMA_VERSION } from "@/config/app"
import type { Recap, SeriesPoint } from "@/features/wrapped/contracts/recap"
import { recapSchema } from "@/features/wrapped/contracts/schemas"

function buildSampleDailyPoints(): SeriesPoint[] {
  const points: SeriesPoint[] = []
  const startMs = Date.UTC(2025, 0, 1)
  for (let i = 0; i < 365; i += 1) {
    const date = new Date(startMs + i * 86_400_000).toISOString().slice(0, 10)
    // Deterministic illustrative cadence across the year (demo showcase fixture)
    const wave = (i * 7 + (i % 5) * 3) % 13
    const value = i % 6 === 0 ? 0 : wave
    const level: SeriesPoint["level"] =
      value === 0 ? 0 : value <= 2 ? 1 : value <= 5 ? 2 : value <= 9 ? 3 : 4
    points.push({
      x: date,
      y: value,
      level,
      label: `${date}: ${value} sample contributions`,
    })
  }
  return points
}

/**
 * Deterministic sample showcase Recap for landing-page demonstrations.
 * Always visibly labeled as illustrative sample data rather than live user stats.
 */
export const SAMPLE_DEMO_RECAP: Recap = recapSchema.parse({
  schemaVersion: SCHEMA_VERSION,
  algorithmVersion: ALGORITHM_VERSION,
  platform: "github",
  profile: {
    id: "sample-octocat-demo",
    username: "sample-builder",
    displayName: "Sample Builder (Demo Fixture)",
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
      id: "annual-contributions",
      label: "Total public contributions",
      value: 1482,
      unit: "contributions",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Illustrative public annual calendar total for preview only.",
    },
    {
      id: "active-days",
      label: "Active days",
      value: 268,
      unit: "days",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Days in the sample UTC calendar with at least 1 event.",
    },
    {
      id: "eligible-days",
      label: "Eligible UTC days",
      value: 365,
      unit: "days",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Elapsed UTC calendar days within the sample period.",
    },
    {
      id: "consistency",
      label: "Consistency",
      value: 73.4,
      unit: "%",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Percentage of eligible UTC days with visible activity.",
    },
    {
      id: "longest-streak",
      label: "Longest streak",
      value: 29,
      unit: "days",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Longest unbroken run of active days in the sample fixture.",
    },
    {
      id: "longest-streak-span",
      label: "Longest streak span",
      value: "2025-09-04 to 2025-10-02",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Inclusive UTC dates for the longest sample streak.",
    },
    {
      id: "ending-streak",
      label: "Year-end streak",
      value: 6,
      unit: "days",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Consecutive active days ending at the sample period cutoff.",
    },
    {
      id: "commit-contributions",
      label: "Commit contributions",
      value: 1124,
      unit: "commits",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Illustrative sample commit count.",
    },
    {
      id: "pull-requests-opened",
      label: "Pull requests opened",
      value: 164,
      unit: "PRs",
      coverage: "complete",
      source: "Sample showcase fixture",
      definition: "Illustrative sample pull requests opened.",
    },
  ],
  series: {
    daily: {
      label: "Sample daily activity (UTC)",
      points: buildSampleDailyPoints(),
    },
    monthly: {
      label: "Sample monthly contributions (UTC)",
      points: [
        { x: "Jan", y: 94 },
        { x: "Feb", y: 108 },
        { x: "Mar", y: 121 },
        { x: "Apr", y: 112 },
        { x: "May", y: 136 },
        { x: "Jun", y: 118 },
        { x: "Jul", y: 99 },
        { x: "Aug", y: 127 },
        { x: "Sep", y: 168 },
        { x: "Oct", y: 154 },
        { x: "Nov", y: 131 },
        { x: "Dec", y: 114 },
      ],
    },
  },
  scenes: [
    {
      id: "welcome",
      kind: "hero",
      title: "Sample Builder's 2025 on GitHub",
      subtitle: "Illustrative Sample Story • Complete 2025 (UTC)",
      badge: "Sample Demo Fixture",
    },
    {
      id: "impact",
      kind: "metric",
      title: "Look what a steady year builds",
      subtitle: "Illustrative public GitHub calendar contributions",
      metricIds: ["annual-contributions"],
    },
    {
      id: "activity",
      kind: "heatmap",
      title: "Every day adds up",
      subtitle: "Sample daily activity rendered with Yearbits semantic tokens",
      seriesId: "daily",
      metricIds: ["active-days"],
    },
    {
      id: "consistency",
      kind: "metric",
      title: "Steady rhythm across the seasons",
      subtitle: "Active days and consistency across eligible UTC days",
      metricIds: ["active-days", "eligible-days", "consistency"],
    },
    {
      id: "streak",
      kind: "metric",
      title: "One day at a time",
      subtitle: "Sample longest run and year-end streak",
      metricIds: ["longest-streak", "longest-streak-span", "ending-streak"],
    },
    {
      id: "peak",
      kind: "chart",
      title: "Peak month: Sep",
      subtitle: "Sample monthly public contribution distribution",
      seriesId: "monthly",
      chartType: "bar",
    },
    {
      id: "collaboration",
      kind: "breakdown",
      title: "Building together",
      subtitle: "Sample public contribution categories",
      items: [
        { label: "Commit contributions", value: 1124, unit: "commits", coverage: "complete" },
        { label: "Pull requests opened", value: 164, unit: "PRs", coverage: "complete" },
        { label: "Issues opened", value: 58, unit: "issues", coverage: "complete" },
        { label: "PR reviews", value: 118, unit: "reviews", coverage: "complete" },
        { label: "Repositories created", value: 18, unit: "repos", coverage: "complete" },
      ],
    },
    {
      id: "finale",
      kind: "summary",
      title: "That's the sample year",
      subtitle: "Sample Demo Story • Enter your own username to see real stats",
      metricIds: [
        "annual-contributions",
        "active-days",
        "longest-streak",
        "commit-contributions",
        "pull-requests-opened",
      ],
    },
  ],
  warnings: [
    "Sample Demo Fixture: numbers on this preview are illustrative only and do not represent a real account.",
  ],
})

