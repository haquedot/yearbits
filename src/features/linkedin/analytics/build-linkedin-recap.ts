import {
  recapSchema,
  type Metric,
  type Recap,
  type Scene,
  type SeriesPoint,
} from "@/features/wrapped";
import { formatUtcDate } from "@/lib/dates";
import type { LinkedInArchiveInput } from "../domain/linkedin-import.schema";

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
];

function resolveIntensityLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

export function buildLinkedInRecapFromArchive(
  archive: LinkedInArchiveInput,
  selectedYear?: number,
  now: Date = new Date(),
): Recap {
  const year = selectedYear ?? archive.year ?? now.getUTCFullYear();
  const isCurrentYear = year === now.getUTCFullYear();
  const window = {
    year,
    start: `${year}-01-01T00:00:00.000Z`,
    endExclusive: `${year + 1}-01-01T00:00:00.000Z`,
    asOf: isCurrentYear ? now.toISOString() : `${year}-12-31T23:59:59.999Z`,
    timezone: "UTC" as const,
    isYearToDate: isCurrentYear,
  };

  const dayCounts = new Map<string, number>();
  const kindCounts = { share: 0, comment: 0, reaction: 0, connection: 0 };

  for (const item of archive.activities) {
    if (item.date.startsWith(`${year}-`)) {
      dayCounts.set(item.date, (dayCounts.get(item.date) ?? 0) + 1);
      kindCounts[item.kind] += 1;
    }
  }

  const dailyPoints: SeriesPoint[] = [];
  const monthTotals = new Array<number>(12).fill(0);
  let totalActivities = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let eligibleDays = 0;

  const startMs = Date.parse(window.start);
  const endMs = Date.parse(window.endExclusive);
  const asOfMs = Date.parse(window.asOf);

  for (let ms = startMs; ms < endMs; ms += 86_400_000) {
    const d = new Date(ms);
    const key = formatUtcDate(d);
    if (ms > asOfMs) {
      dailyPoints.push({ x: key, y: null, level: "future" });
      continue;
    }

    eligibleDays += 1;
    const count = dayCounts.get(key) ?? 0;
    totalActivities += count;
    monthTotals[d.getUTCMonth()] += count;

    if (count > 0) {
      activeDays += 1;
      runningStreak += 1;
      if (runningStreak > longestStreak) longestStreak = runningStreak;
    } else {
      runningStreak = 0;
    }

    dailyPoints.push({
      x: key,
      y: count,
      level: resolveIntensityLevel(count),
    });
  }

  const consistency =
    eligibleDays > 0 ? Math.round((activeDays / eligibleDays) * 100) : 0;

  let busiestMonthIdx = 0;
  for (let i = 1; i < 12; i += 1) {
    if (monthTotals[i] > monthTotals[busiestMonthIdx]) {
      busiestMonthIdx = i;
    }
  }

  const monthlyPoints: SeriesPoint[] = MONTH_NAMES.map((label, idx) => ({
    x: label,
    y: monthTotals[idx],
  }));

  const metrics: Metric[] = [
    {
      id: "annual-contributions",
      label: "LinkedIn activities",
      value: totalActivities,
      unit: "activities",
      coverage: "complete",
      source: "linkedin.csvExport",
      definition: "Total LinkedIn activities parsed from your local CSV export.",
    },
    {
      id: "active-days",
      label: "Active days",
      value: activeDays,
      unit: "days",
      coverage: "complete",
      source: "linkedin.csvExport",
      definition: "UTC days with at least one LinkedIn activity.",
    },
    {
      id: "longest-streak",
      label: "Longest streak",
      value: longestStreak,
      unit: "days",
      coverage: "complete",
      source: "linkedin.csvExport",
      definition: "Longest consecutive run of active UTC days.",
    },
    {
      id: "consistency",
      label: "Year consistency",
      value: consistency,
      unit: "%",
      coverage: "complete",
      source: "linkedin.csvExport",
      definition: "Percentage of eligible UTC days with activity.",
    },
  ];

  const scenes: Scene[] = [
    {
      id: "intro",
      kind: "hero",
      title: `${archive.displayName ?? archive.username}'s ${year} on LinkedIn`,
      subtitle: "Imported locally from your LinkedIn Data Export CSV",
    },
    {
      id: "total",
      kind: "metric",
      title: "Your professional cadence",
      subtitle: `Total LinkedIn activities in ${year}`,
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
    {
      id: "breakdown",
      kind: "breakdown",
      title: "Activity mix",
      subtitle: "Parsed from your LinkedIn CSV export",
      items: [
        { label: "Shares & Posts", value: kindCounts.share, unit: "items", coverage: "complete" },
        { label: "Comments", value: kindCounts.comment, unit: "items", coverage: "complete" },
        { label: "Reactions", value: kindCounts.reaction, unit: "items", coverage: "complete" },
        { label: "Connections", value: kindCounts.connection, unit: "items", coverage: "complete" },
      ],
    },
    {
      id: "summary",
      kind: "summary",
      title: `Your ${year} LinkedIn Yearbits`,
      subtitle: "Parsed 100% locally in your browser",
      metricIds: [
        "annual-contributions",
        "active-days",
        "longest-streak",
        "consistency",
      ],
    },
  ];

  return recapSchema.parse({
    schemaVersion: 1,
    algorithmVersion: "1.0.0",
    platform: "linkedin",
    profile: {
      id: archive.username,
      username: archive.username,
      displayName: archive.displayName ?? archive.username,
      profileUrl: `https://www.linkedin.com/in/${archive.username}`,
    },
    period: window,
    coverage: window.isYearToDate ? "partial" : "complete",
    generatedAt: now.toISOString(),
    metrics,
    series: {
      daily: {
        id: "daily",
        label: "Daily activities",
        points: dailyPoints,
      },
      monthly: {
        id: "monthly",
        label: "Monthly activities",
        points: monthlyPoints,
      },
    },
    scenes,
    warnings: [],
  });
}

