/* eslint-disable @next/next/no-img-element */
import "server-only"

import fs from "node:fs"
import path from "node:path"

import {
  alignCalendarWeeks,
  computeCommitDensityPercent,
  computeWeekMonthLabels,
} from "@/components/ui/heatmap"
import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import { EXPORT_LIMITS } from "@/config/limits"
import type { Metric, Recap, SeriesPoint } from "@/features/wrapped"
import { formatHour12, normalizeTimezone, rebucketTimestampsByTimezone } from "@/lib/timezone"

export interface ExportCardRenderInput {
  recap: Recap
  size: "square"
  canonicalUrl: string
  avatarDataUri?: string
  timezone?: string
}

const COLORS = {
  cream: "#EAEBD0",
  card: "#FAF4E4",
  panelBg: "rgba(253, 248, 236, 0.94)",
  pillBg: "rgba(253, 248, 236, 0.96)",
  border: "rgba(41, 37, 31, 0.12)",
  divider: "rgba(41, 37, 31, 0.14)",
  frameBorder: "rgba(41, 37, 31, 0.16)",
  foreground: "#29251F",
  mutedForeground: "#4A473B",
  deepRed: "#AF3E3E",
  red: "#CD5656",
  coral: "#DA6C6C",
  heatmap0: "#E4E2CE",
  heatmapUnknown: "#D4D4BD",
  heatmapFuture: "#ECECD9",
  white: "#FFFFFF",
} as const

interface CachedAssets {
  logoDataUri: string
  modalBgDataUri: string
  fonts: {
    name: string
    data: ArrayBuffer
    weight: 400 | 600 | 700 | 800
    style: "normal"
  }[]
}

let cachedAssets: CachedAssets | null = null
const avatarMaxBytes = 1_500_000

function readFileAsArrayBuffer(filePath: string): ArrayBuffer {
  const buf = fs.readFileSync(filePath)
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
}

function getBundledAssets(): CachedAssets {
  if (cachedAssets) {
    return cachedAssets
  }

  const root = process.cwd()
  const logoBuf = fs.readFileSync(
    path.join(root, "public", "assets", "logos", "logo_icon.png")
  )
  const modalBgBuf = fs.readFileSync(
    path.join(
      root,
      "public",
      "assets",
      "home",
      "yearbits-modal-background-export.png"
    )
  )

  const fontsDir = path.join(
    root,
    "src",
    "features",
    "sharing",
    "server",
    "fonts"
  )

  cachedAssets = {
    logoDataUri: `data:image/png;base64,${logoBuf.toString("base64")}`,
    modalBgDataUri: `data:image/png;base64,${modalBgBuf.toString("base64")}`,
    fonts: [
      {
        name: "Outfit",
        data: readFileAsArrayBuffer(path.join(fontsDir, "outfit-700.ttf")),
        weight: 700,
        style: "normal",
      },
      {
        name: "Outfit",
        data: readFileAsArrayBuffer(path.join(fontsDir, "outfit-800.ttf")),
        weight: 800,
        style: "normal",
      },
      {
        name: "Plus Jakarta Sans",
        data: readFileAsArrayBuffer(
          path.join(fontsDir, "plus-jakarta-sans-400.ttf")
        ),
        weight: 400,
        style: "normal",
      },
      {
        name: "Plus Jakarta Sans",
        data: readFileAsArrayBuffer(
          path.join(fontsDir, "plus-jakarta-sans-600.ttf")
        ),
        weight: 600,
        style: "normal",
      },
      {
        name: "Plus Jakarta Sans",
        data: readFileAsArrayBuffer(
          path.join(fontsDir, "plus-jakarta-sans-700.ttf")
        ),
        weight: 700,
        style: "normal",
      },
    ],
  }

  return cachedAssets
}

export function getExportResponseFonts() {
  return getBundledAssets().fonts
}

/**
 * Safely fetches an HTTPS avatar image from the allowlisted avatar hosts so Satori renders
 * the real profile portrait in live requests while falling back cleanly in offline tests.
 */
export async function loadTrustedAvatarDataUri(
  avatarUrl?: string
): Promise<string | undefined> {
  if (!avatarUrl) {
    return undefined
  }
  let parsed: URL
  try {
    parsed = new URL(avatarUrl)
  } catch {
    return undefined
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.port || parsed.username || parsed.password ||
    !TRUSTED_AVATAR_HOSTS.some((host) => host === parsed.hostname)
  ) {
    return undefined
  }

  parsed.searchParams.set("s", "160")
  try {
    const response = await fetch(parsed.toString(), {
      headers: { Accept: "image/png,image/jpeg" },
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > avatarMaxBytes) {
      return undefined
    }
    const contentType = response.headers.get("content-type")?.split(";")[0]?.trim()
    if (contentType !== "image/png" && contentType !== "image/jpeg") {
      return undefined
    }
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let bytes = 0
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        bytes += value.byteLength
        if (bytes > avatarMaxBytes) {
          await reader.cancel()
          return undefined
        }
        chunks.push(value)
      }
    } finally {
      reader.releaseLock()
    }
    if (!bytes) return undefined
    return `data:${contentType};base64,${Buffer.concat(chunks, bytes).toString("base64")}`
  } catch {
    return undefined
  }
}

function pickMetric(metrics: readonly Metric[], id: string): Metric | undefined {
  return metrics.find((metric) => metric.id === id)
}

function formatStat(metric: Metric | undefined): string {
  if (!metric || metric.coverage === "unavailable" || metric.value === null) {
    return "—"
  }
  if (typeof metric.value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: Number.isInteger(metric.value) ? 0 : 1,
    }).format(metric.value)
  }
  return metric.value
}

function formatCoverageText(recap: Recap): string {
  if (recap.coverage === "unavailable") {
    return "Calendar Unavailable"
  }
  if (recap.coverage === "partial") {
    return recap.period.isYearToDate ? "Year to Date · Partial" : "Partial Coverage"
  }
  return recap.period.isYearToDate ? "Year to Date (UTC)" : "Complete Year (UTC)"
}

function blendHex(baseHex: string, accentHex: string, fraction: number): string {
  const clamped = Math.max(0, Math.min(1, fraction))
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
  const [r1, g1, b1] = parse(baseHex)
  const [r2, g2, b2] = parse(accentHex)
  const r = Math.round(r1 + (r2 - r1) * clamped)
  const g = Math.round(g1 + (g2 - g1) * clamped)
  const b = Math.round(b1 + (b2 - b1) * clamped)
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`
}

function resolveHeatmapCellColor(point: SeriesPoint, maxCount: number): string {
  if (point.level === "future") {
    return COLORS.heatmapFuture
  }
  if (point.level === "unknown" || point.y === null) {
    return COLORS.heatmapUnknown
  }
  if (point.y <= 0) {
    return COLORS.heatmap0
  }
  const density = computeCommitDensityPercent(point.y, maxCount)
  return blendHex(COLORS.heatmap0, COLORS.deepRed, density / 100)
}

type KpiIconKind = "code" | "commit" | "pr" | "calendar" | "flame" | "award"
type HighlightIconKind = "trophy" | "trend" | "target"

function renderKpiIcon(kind: KpiIconKind, color: string) {
  switch (kind) {
    case "code":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m18 16 4-4-4-4" />
          <path d="m6 8-4 4 4 4" />
          <path d="m14.5 4-5 16" />
        </svg>
      )
    case "commit":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <line x1="3" x2="9" y1="12" y2="12" />
          <line x1="15" x2="21" y1="12" y2="12" />
        </svg>
      )
    case "pr":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="18" r="3" />
          <circle cx="6" cy="6" r="3" />
          <path d="M13 6h3a2 2 0 0 1 2 2v7" />
          <line x1="6" x2="6" y1="9" y2="21" />
        </svg>
      )
    case "calendar":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
          <path d="m9 16 2 2 4-4" />
        </svg>
      )
    case "flame":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      )
    case "award":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      )
  }
}

function renderHighlightIcon(kind: HighlightIconKind, color: string) {
  switch (kind) {
    case "trophy":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      )
    case "trend":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      )
    case "target":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      )
  }
}

function renderGitHubMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={COLORS.foreground}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

/**
 * Renders the upgraded 1080x1080 Yearbits PNG card with zero word truncation,
 * 2-row spacious tactile metric cards, weekday-aligned monotonic-density heatmap,
 * and integrated highlight insights.
 */
export function buildSquareExportElement(input: ExportCardRenderInput) {
  const { recap, canonicalUrl, avatarDataUri } = input
  const assets = getBundledAssets()
  const overview = recap.insights?.overview
  const ownerBreakdown = overview?.privateScopeIncluded
    ? [
        overview.publicContributions === null ? null : `${overview.publicContributions.toLocaleString("en-US")} public contributions`,
        overview.privateContributions === null ? null : `${overview.privateContributions.toLocaleString("en-US")} private contributions`,
      ].filter(Boolean).join(" · ") || "Includes authorized private activity"
    : null

  const annual = pickMetric(recap.metrics, "annual-contributions")
  const commits = pickMetric(recap.metrics, "commit-contributions")
  const prs = pickMetric(recap.metrics, "pull-requests-opened")
  const activeDays = pickMetric(recap.metrics, "active-days")
  const longestStreak = pickMetric(recap.metrics, "longest-streak")
  const consistency = pickMetric(recap.metrics, "consistency")
  const prReviews = pickMetric(recap.metrics, "pr-reviews")
  const favoriteWeekday = pickMetric(recap.metrics, "favorite-weekday")
  const busiestMonth = pickMetric(recap.metrics, "busiest-month")

  const displayName = recap.profile.displayName || recap.profile.username
  const usernameLine = `@${recap.profile.username}`
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const coverageText = formatCoverageText(recap)
  const generatedDate = recap.generatedAt.slice(0, 10)
  const dailyPoints = recap.series.daily?.points ?? []
  const weeks = alignCalendarWeeks(dailyPoints)
  const monthLabels = computeWeekMonthLabels(weeks)
  const maxDailyCount = dailyPoints.reduce(
    (max, p) => (typeof p.y === "number" && p.y > max ? p.y : max),
    0
  )

  const personalityLabel = recap.insights?.personality?.label
  const commitTime = recap.insights?.commitTime
  const timezone = normalizeTimezone(input.timezone, commitTime?.timezone)
  const rhythm = commitTime?.authoredTimestamps.length && timezone !== commitTime.timezone
    ? rebucketTimestampsByTimezone(commitTime.authoredTimestamps, timezone)
    : commitTime
  const peakHour = rhythm?.mostActiveHour
  const topRepo = recap.insights?.repositories?.topRepositories.find(
    (repository) => repository.visibility === "public"
  )?.nameWithOwner
  const cleanCanonical = canonicalUrl.replace(/^https?:\/\//, "")

  const row1Cards: {
    label: string
    value: string
    cardBg: string
    cardBorder: string
    iconBg: string
    iconColor: string
    icon: KpiIconKind
    hero?: boolean
  }[] = [
      {
        label: "Total Contributions",
        value: formatStat(annual),
        cardBg: "#FCEEEB",
        cardBorder: "#EED0C8",
        iconBg: "#F7DAD3",
        iconColor: "#AF3E3E",
        icon: "code",
        hero: true,
      },
      {
        label: "Commits",
        value: formatStat(commits),
        cardBg: "#EDF4FC",
        cardBorder: "#CADDF1",
        iconBg: "#DCEAF8",
        iconColor: "#265E97",
        icon: "commit",
      },
      {
        label: "Active Days",
        value: formatStat(activeDays),
        cardBg: "#DCE9D5",
        cardBorder: "#B9D4AD",
        iconBg: "#C9DFBF",
        iconColor: "#1E4627",
        icon: "calendar",
      },
    ]

  const row2Cards: {
    label: string
    value: string
    cardBg: string
    cardBorder: string
    iconBg: string
    iconColor: string
    icon: KpiIconKind
  }[] = [
      {
        label: "Pull Requests",
        value: formatStat(prs),
        cardBg: "#FDF5E0",
        cardBorder: "#ECE0BD",
        iconBg: "#F7EAC6",
        iconColor: "#9A6C12",
        icon: "pr",
      },
      {
        label: "Longest Streak",
        value:
          longestStreak && typeof longestStreak.value === "number"
            ? `${formatStat(longestStreak)} days`
            : formatStat(longestStreak),
        cardBg: "#FDECEB",
        cardBorder: "#F0CDCB",
        iconBg: "#F9D8D6",
        iconColor: "#AF3E3E",
        icon: "flame",
      },
      personalityLabel
        ? {
          label: "Developer Archetype",
          value: personalityLabel,
          cardBg: "#F5F5E3",
          cardBorder: "#CACBB3",
          iconBg: "#F0D0C1",
          iconColor: "#AF3E3E",
          icon: "award",
        }
        : {
          label: "Pull Request Reviews",
          value: formatStat(prReviews),
          cardBg: "#F2ECFA",
          cardBorder: "#DCD0EE",
          iconBg: "#E6DAF6",
          iconColor: "#6B439B",
          icon: "award",
        },
    ]

  const highlights: {
    title: string
    subtitle: string
    icon: HighlightIconKind
    iconBg: string
    iconColor: string
  }[] = [
      {
        title:
          consistency && consistency.value !== null
            ? `${formatStat(consistency)}% Active`
            : `${formatStat(prReviews)} Reviews`,
        subtitle:
          consistency && consistency.value !== null
            ? "Year consistency"
            : "Pull request reviews",
        icon: "trophy",
        iconBg: "#F7EAC6",
        iconColor: "#9A6C12",
      },
      {
        title:
          favoriteWeekday && favoriteWeekday.value !== null
            ? `${formatStat(favoriteWeekday)}s`
            : "Quiet",
        subtitle: "Most active weekday (UTC)",
        icon: "trend",
        iconBg: "#DCE9D5",
        iconColor: "#1E4627",
      },
      rhythm && peakHour
        ? {
          title: formatHour12(peakHour.hour),
          subtitle: `Peak commit hour · ${rhythm.timezone}`,
          icon: "target",
          iconBg: "#F7DAD3",
          iconColor: "#AF3E3E",
        }
        : {
          title:
            busiestMonth && busiestMonth.value !== null
              ? `${formatStat(busiestMonth)} ${recap.period.year}`
              : `${recap.period.year} UTC`,
          subtitle: topRepo ? `Top: ${topRepo}` : "Most active month",
          icon: "target",
          iconBg: "#F7DAD3",
          iconColor: "#AF3E3E",
        },
    ]

  const nameFontSize =
    displayName.length > 36 ? "20px" : displayName.length > 24 ? "24px" : "28px"

  return (
    <div
      style={{
        width: `${EXPORT_LIMITS.squareWidth}px`,
        height: `${EXPORT_LIMITS.squareHeight}px`,
        display: "flex",
        position: "relative",
        backgroundColor: COLORS.cream,
        color: COLORS.foreground,
        padding: "0px",
        fontFamily: '"Plus Jakarta Sans", sans-serif',
      }}
    >
      {/* Inner Yearbits modal card (1008 x 1008) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          width: `${EXPORT_LIMITS.squareWidth}px`,
          height: `${EXPORT_LIMITS.squareHeight}px`,
          backgroundColor: COLORS.card,
          border: `2px solid ${COLORS.frameBorder}`,
          borderRadius: "0px",
          overflow: "hidden",
          padding: "26px 34px 22px 34px",
          boxShadow: "0 18px 40px rgba(41, 37, 31, 0.14)",
        }}
      >
        <img
          src={assets.modalBgDataUri}
          alt=""
          style={{
            position: "absolute",
            top: "0px",
            left: "0px",
            width: `${EXPORT_LIMITS.squareWidth}px`,
            height: `${EXPORT_LIMITS.squareHeight}px`,
          }}
        />

        {/* Brand Header & Centered Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <img
              src={assets.logoDataUri}
              alt=""
              width={26}
              height={26}
              style={{ width: "26px", height: "26px" }}
            />
            <div
              style={{
                display: "flex",
                fontFamily: '"Outfit", sans-serif',
                fontSize: "22px",
                fontWeight: 700,
                color: COLORS.deepRed,
              }}
            >
              yearbits.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontFamily: '"Outfit", sans-serif',
              fontSize: "46px",
              fontWeight: 800,
              color: COLORS.foreground,
              lineHeight: 1.06,
              letterSpacing: "-0.02em",
            }}
          >
            <span>Your</span>
            <span style={{ color: COLORS.red }}>{String(recap.period.year)}</span>
            <span>Yearbits</span>
          </div>
        </div>

        {/* Profile Identity Banner Card (zero word truncation) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              flex: 1,
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "76px",
                height: "76px",
                borderRadius: "20px",
                backgroundColor: COLORS.white,
                border: `2.5px solid ${COLORS.border}`,
                flexShrink: 0,
              }}
            >
              {avatarDataUri ? (
                <img
                  src={avatarDataUri}
                  alt=""
                  width={66}
                  height={66}
                  style={{
                    width: "66px",
                    height: "66px",
                    borderRadius: "14px",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "66px",
                    height: "66px",
                    borderRadius: "14px",
                    backgroundColor: COLORS.deepRed,
                    color: COLORS.white,
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: "24px",
                    fontWeight: 800,
                  }}
                >
                  {initials}
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                flex: 1,
                minWidth: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                {renderGitHubMark()}
                <div
                  style={{
                    display: "flex",
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: nameFontSize,
                    fontWeight: 800,
                    color: COLORS.foreground,
                    lineHeight: 1.15,
                  }}
                >
                  {displayName}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: COLORS.mutedForeground,
                }}
              >
                {`${usernameLine} · ${recap.period.start.slice(0, 10)} – ${recap.period.asOf.slice(0, 10)} (UTC)`}
              </div>
              {ownerBreakdown && (
                <div style={{ display: "flex", fontSize: "14px", fontWeight: 700, color: COLORS.foreground }}>
                  {ownerBreakdown}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2-Row Spacious Tactile Metrics Grid (zero squeezed labels) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            position: "relative",
          }}
        >
          {[row1Cards, row2Cards].map((row, rowIndex) => (
            <div
              key={rowIndex}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              {row.map((item) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flex: "hero" in item && item.hero ? 1.25 : 1,
                    backgroundColor: item.cardBg,
                    border: `1.5px solid ${item.cardBorder}`,
                    borderRadius: "18px",
                    padding: "12px 14px",
                    boxShadow: "0 4px 10px rgba(41, 37, 31, 0.06)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "40px",
                      height: "40px",
                      borderRadius: "12px",
                      backgroundColor: item.iconBg,
                      flexShrink: 0,
                    }}
                  >
                    {renderKpiIcon(item.icon, item.iconColor)}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        fontFamily: '"Outfit", sans-serif',
                        fontSize: item.value.length > 14 ? "18px" : "25px",
                        fontWeight: 800,
                        color: "hero" in item && item.hero ? COLORS.deepRed : COLORS.foreground,
                        lineHeight: 1.08,
                      }}
                    >
                      {item.value}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: COLORS.mutedForeground,
                      }}
                    >
                      {item.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Weekday-Aligned Annual Heatmap Card with Continuous Per-Commit Density */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: COLORS.panelBg,
            border: `1.5px solid ${COLORS.border}`,
            borderRadius: "22px",
            padding: "15px 20px",
            gap: "8px",
            position: "relative",
            boxShadow: "0 4px 12px rgba(41, 37, 31, 0.05)",
          }}
        >
          {weeks.length > 0 ? (
            <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: "30px",
                  paddingTop: "20px",
                  gap: "3.5px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: COLORS.mutedForeground,
                }}
              >
                {["", "Mon", "", "Wed", "", "Fri", ""].map((day, row) => (
                  <span key={row} style={{ height: "12px", lineHeight: "12px" }}>{day}</span>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  gap: "3.5px",
                  flex: 1,
                  justifyContent: "space-between",
                }}
              >
                {weeks.map((week, wIdx) => (
                  <div
                    key={week.find(Boolean)?.x ?? `w-${wIdx}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "3.5px",
                    }}
                  >
                    <div style={{ display: "flex", position: "relative", height: "16.5px", width: "12px" }}>
                      <span style={{ position: "absolute", left: 0, top: 0, fontSize: "13px", fontWeight: 600, color: COLORS.mutedForeground }}>
                        {monthLabels[wIdx]}
                      </span>
                    </div>
                    {week.map((day, rowIdx) =>
                      day ? (
                        <div
                          key={day.x}
                          style={{
                            width: "12px",
                            height: "12px",
                            borderRadius: "3px",
                            backgroundColor: resolveHeatmapCellColor(
                              day,
                              maxDailyCount
                            ),
                          }}
                        />
                      ) : (
                        <div
                          key={`spacer-${wIdx}-${rowIdx}`}
                          style={{
                            width: "12px",
                            height: "12px",
                          }}
                        />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "102px",
                fontSize: "15px",
                color: COLORS.mutedForeground,
              }}
            >
              {recap.warnings[0] ?? "Daily public contribution grid summary"}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingLeft: "42px",
              fontSize: "11px",
              fontWeight: 600,
              color: COLORS.mutedForeground,
            }}
          >
            <span>{topRepo ? `Top repository: ${topRepo}` : "Aligned Sun–Sat UTC calendar"}</span>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <span>Less</span>
              {[COLORS.heatmap0, blendHex(COLORS.heatmap0, COLORS.deepRed, 0.25), blendHex(COLORS.heatmap0, COLORS.deepRed, 0.5), blendHex(COLORS.heatmap0, COLORS.deepRed, 0.75), COLORS.deepRed].map(
                (swatch, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "2.5px",
                      backgroundColor: swatch,
                    }}
                  />
                )
              )}
              <span>More</span>
            </div>
          </div>
        </div>

        {/* 3-Column Highlight Strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: COLORS.panelBg,
            border: `1.5px solid ${COLORS.border}`,
            borderRadius: "20px",
            padding: "13px 18px",
            position: "relative",
            boxShadow: "0 4px 12px rgba(41, 37, 31, 0.05)",
          }}
        >
          {highlights.map((h, idx) => (
            <div
              key={h.subtitle}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                flex: 1,
                borderLeft: idx > 0 ? `1.5px solid ${COLORS.divider}` : "none",
                paddingLeft: idx > 0 ? "12px" : "0px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "38px",
                  height: "38px",
                  borderRadius: "11px",
                  backgroundColor: h.iconBg,
                  flexShrink: 0,
                }}
              >
                {renderHighlightIcon(h.icon, h.iconColor)}
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "1px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: "19px",
                    fontWeight: 700,
                    color: COLORS.foreground,
                  }}
                >
                  {h.title}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: COLORS.mutedForeground,
                  }}
                >
                  {h.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Full Non-Truncated Attribution Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            alignSelf: "center",
            flexWrap: "wrap",
            gap: "8px",
            padding: "6px 18px",
            borderRadius: "999px",
            backgroundColor: COLORS.pillBg,
            border: `1px solid ${COLORS.border}`,
            fontSize: "12px",
            fontWeight: 600,
            color: COLORS.mutedForeground,
            position: "relative",
          }}
        >
          <span>{cleanCanonical}</span>
          <span>·</span>
          <span>{`Generated ${generatedDate} · by @haquedot`}</span>
        </div>
      </div>
    </div>
  )
}

export const RENDER_EXPORT_SIZE = {
  width: EXPORT_LIMITS.squareWidth,
  height: EXPORT_LIMITS.squareHeight,
} as const
