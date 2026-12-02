/* eslint-disable @next/next/no-img-element */
import "server-only"

import fs from "node:fs"
import path from "node:path"

import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import { EXPORT_LIMITS } from "@/config/limits"
import type { Metric, Recap, SeriesPoint } from "@/features/wrapped"

export interface ExportCardRenderInput {
  recap: Recap
  size: "square"
  canonicalUrl: string
  avatarDataUri?: string
}

const COLORS = {
  cream: "#EAEBD0",
  card: "#FAF4E4",
  panelBg: "rgba(253, 248, 236, 0.92)",
  pillBg: "rgba(253, 248, 236, 0.94)",
  border: "rgba(41, 37, 31, 0.12)",
  divider: "rgba(41, 37, 31, 0.14)",
  frameBorder: "rgba(41, 37, 31, 0.16)",
  foreground: "#29251F",
  mutedForeground: "#4A473B",
  deepRed: "#AF3E3E",
  red: "#CD5656",
  heatmap0: "#E4E2CE",
  heatmap1: "#F0B9B0",
  heatmap2: "#E07872",
  heatmap3: "#CD5656",
  heatmap4: "#AF3E3E",
  heatmapUnknown: "#D4D4BD",
  heatmapFuture: "#ECECD9",
  white: "#FFFFFF",
} as const

const MONTH_SHORT_NAMES = [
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
    !TRUSTED_AVATAR_HOSTS.some((host) => host === parsed.hostname)
  ) {
    return undefined
  }

  try {
    const response = await fetch(parsed.toString(), {
      headers: { Accept: "image/png,image/jpeg" },
      signal: AbortSignal.timeout(1500),
    })
    if (!response.ok) {
      return undefined
    }
    const contentType = response.headers.get("content-type")?.split(";")[0]?.trim()
    if (contentType !== "image/png" && contentType !== "image/jpeg") {
      return undefined
    }
    const buf = Buffer.from(await response.arrayBuffer())
    if (buf.length === 0 || buf.length > 1_500_000) {
      return undefined
    }
    return `data:${contentType};base64,${buf.toString("base64")}`
  } catch {
    return undefined
  }
}

function pickMetric(metrics: readonly Metric[], id: string): Metric | undefined {
  return metrics.find((metric) => metric.id === id)
}

function formatStat(metric: Metric | undefined): string {
  if (!metric || metric.value === null) {
    return "—"
  }
  if (typeof metric.value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: Number.isInteger(metric.value) ? 0 : 1,
    }).format(metric.value)
  }
  return metric.value
}

function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value
  }
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`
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

function resolveHeatmapCellColor(point: SeriesPoint): string {
  const level =
    point.level !== undefined
      ? point.level
      : point.y === null
        ? "unknown"
        : point.y <= 0
          ? 0
          : point.y <= 2
            ? 1
            : point.y <= 5
              ? 2
              : point.y <= 9
                ? 3
                : 4

  switch (level) {
    case 0:
      return COLORS.heatmap0
    case 1:
      return COLORS.heatmap1
    case 2:
      return COLORS.heatmap2
    case 3:
      return COLORS.heatmap3
    case 4:
      return COLORS.heatmap4
    case "future":
      return COLORS.heatmapFuture
    default:
      return COLORS.heatmapUnknown
  }
}

function chunkIntoWeeks(points: readonly SeriesPoint[]): SeriesPoint[][] {
  const weeks: SeriesPoint[][] = []
  for (let i = 0; i < points.length; i += 7) {
    weeks.push(points.slice(i, i + 7))
  }
  return weeks
}

type KpiIconKind = "code" | "commit" | "pr" | "calendar" | "flame"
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
 * Renders the 1080x1080 square Yearbits PNG matching designs/result_modal.png,
 * embedding the approved pixel-art background, authentic logo_icon.png,
 * Outfit + Plus Jakarta Sans fonts, 5 pastel KPI tiles, daily heatmap, and 3 callouts.
 */
export function buildSquareExportElement(input: ExportCardRenderInput) {
  const { recap, canonicalUrl, avatarDataUri } = input
  const assets = getBundledAssets()

  const annual = pickMetric(recap.metrics, "annual-contributions")
  const commits = pickMetric(recap.metrics, "commit-contributions")
  const prs = pickMetric(recap.metrics, "pull-requests-opened")
  const activeDays = pickMetric(recap.metrics, "active-days")
  const longestStreak = pickMetric(recap.metrics, "longest-streak")
  const consistency = pickMetric(recap.metrics, "consistency")
  const prReviews = pickMetric(recap.metrics, "pr-reviews")
  const favoriteWeekday = pickMetric(recap.metrics, "favorite-weekday")
  const busiestMonth = pickMetric(recap.metrics, "busiest-month")

  const displayName = truncateText(
    recap.profile.displayName || recap.profile.username,
    28
  )
  const usernameLine = `@${truncateText(recap.profile.username, 28)}`
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const coverageText = formatCoverageText(recap)
  const generatedDate = recap.generatedAt.slice(0, 10)
  const dailyPoints = recap.series.daily?.points ?? []
  const weeks = chunkIntoWeeks(dailyPoints).slice(0, 53)

  const kpis: {
    label: string
    value: string
    cardBg: string
    cardBorder: string
    iconBg: string
    iconColor: string
    icon: KpiIconKind
  }[] = [
    {
      label: "Contributions",
      value: formatStat(annual),
      cardBg: "#FCEEEB",
      cardBorder: "#EED0C8",
      iconBg: "#F7DAD3",
      iconColor: "#AF3E3E",
      icon: "code",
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
      label: "Pull Requests",
      value: formatStat(prs),
      cardBg: "#FDF5E0",
      cardBorder: "#ECE0BD",
      iconBg: "#F7EAC6",
      iconColor: "#9A6C12",
      icon: "pr",
    },
    {
      label: "Active Days",
      value: formatStat(activeDays),
      cardBg: "#F2ECFA",
      cardBorder: "#DCD0EE",
      iconBg: "#E6DAF6",
      iconColor: "#6B439B",
      icon: "calendar",
    },
    {
      label: "Streak",
      value:
        longestStreak && typeof longestStreak.value === "number"
          ? `${formatStat(longestStreak)}-day`
          : formatStat(longestStreak),
      cardBg: "#FDECEB",
      cardBorder: "#F0CDCB",
      iconBg: "#F9D8D6",
      iconColor: "#AF3E3E",
      icon: "flame",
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
      subtitle: "Most active weekday",
      icon: "trend",
      iconBg: "#DCE9D5",
      iconColor: "#1E4627",
    },
    {
      title:
        busiestMonth && busiestMonth.value !== null
          ? `${formatStat(busiestMonth)} ${recap.period.year}`
          : `${recap.period.year} UTC`,
      subtitle: "Most active month",
      icon: "target",
      iconBg: "#F7DAD3",
      iconColor: "#AF3E3E",
    },
  ]

  return (
    <div
      style={{
        width: `${EXPORT_LIMITS.squareWidth}px`,
        height: `${EXPORT_LIMITS.squareHeight}px`,
        display: "flex",
        position: "relative",
        backgroundColor: COLORS.cream,
        color: COLORS.foreground,
        padding: "44px",
        fontFamily: '"Plus Jakarta Sans", sans-serif',
      }}
    >
      {/* Inner result modal card (992 x 992) matching result_modal.png */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          width: "992px",
          height: "992px",
          backgroundColor: COLORS.card,
          border: `2px solid ${COLORS.frameBorder}`,
          borderRadius: "36px",
          overflow: "hidden",
          padding: "32px 38px 26px 38px",
          boxShadow: "0 18px 40px rgba(41, 37, 31, 0.14)",
        }}
      >
        {/* Real pixel-art background image baked from approved yearbits-modal-background.svg */}
        <img
          src={assets.modalBgDataUri}
          alt=""
          width={992}
          height={992}
          style={{
            position: "absolute",
            top: "0px",
            left: "0px",
            width: "992px",
            height: "992px",
          }}
        />

        {/* Brand Header & Centered Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "4px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <img
              src={assets.logoDataUri}
              alt=""
              width={28}
              height={28}
              style={{ width: "28px", height: "28px" }}
            />
            <div
              style={{
                display: "flex",
                fontFamily: '"Outfit", sans-serif',
                fontSize: "24px",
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
              fontSize: "52px",
              fontWeight: 800,
              color: COLORS.foreground,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
            }}
          >
            <span>Your</span>
            <span style={{ color: COLORS.red }}>{String(recap.period.year)}</span>
            <span>Yearbits</span>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "18px",
              fontWeight: 500,
              color: COLORS.mutedForeground,
            }}
          >
            {`A visual year in code for your ${recap.platform === "github" ? "GitHub" : recap.platform} activity.`}
          </div>
        </div>

        {/* Profile strip resting across scenic horizon */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
            marginTop: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "96px",
                height: "96px",
                borderRadius: "24px",
                backgroundColor: COLORS.white,
                border: `3px solid ${COLORS.border}`,
                boxShadow: "0 8px 20px rgba(41, 37, 31, 0.14)",
              }}
            >
              {avatarDataUri ? (
                <img
                  src={avatarDataUri}
                  alt=""
                  width={82}
                  height={82}
                  style={{
                    width: "82px",
                    height: "82px",
                    borderRadius: "18px",
                  }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "82px",
                    height: "82px",
                    borderRadius: "18px",
                    backgroundColor: COLORS.deepRed,
                    color: COLORS.white,
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: "30px",
                    fontWeight: 800,
                  }}
                >
                  {initials}
                </div>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {renderGitHubMark()}
                <div
                  style={{
                    display: "flex",
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: "30px",
                    fontWeight: 800,
                    color: COLORS.foreground,
                  }}
                >
                  {displayName}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "16px",
                  fontWeight: 600,
                  color: COLORS.mutedForeground,
                }}
              >
                {`${usernameLine} · UTC ${recap.period.start.slice(0, 10)} – ${recap.period.asOf.slice(0, 10)}`}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              backgroundColor: COLORS.pillBg,
              border: `1.5px solid ${COLORS.border}`,
              borderRadius: "999px",
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: 700,
              color: COLORS.foreground,
              boxShadow: "0 4px 10px rgba(41, 37, 31, 0.08)",
            }}
          >
            {coverageText}
          </div>
        </div>

        {/* 5 Pastel Tinted KPI Cards with Left Icon Chips matching result_modal.png */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "10px",
            position: "relative",
          }}
        >
          {kpis.map((item) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flex: 1,
                backgroundColor: item.cardBg,
                border: `1.5px solid ${item.cardBorder}`,
                borderRadius: "18px",
                padding: "14px 12px",
                boxShadow: "0 4px 10px rgba(41, 37, 31, 0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "36px",
                  height: "36px",
                  borderRadius: "11px",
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
                  gap: "1px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontFamily: '"Outfit", sans-serif',
                    fontSize: "24px",
                    fontWeight: 800,
                    color: COLORS.foreground,
                    lineHeight: 1.05,
                  }}
                >
                  {item.value}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "12px",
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

        {/* Annual Heatmap Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: COLORS.panelBg,
            border: `1.5px solid ${COLORS.border}`,
            borderRadius: "22px",
            padding: "18px 22px",
            gap: "10px",
            position: "relative",
            boxShadow: "0 4px 12px rgba(41, 37, 31, 0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingLeft: "42px",
              fontSize: "13px",
              fontWeight: 600,
              color: COLORS.mutedForeground,
            }}
          >
            {MONTH_SHORT_NAMES.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>

          {weeks.length > 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  height: "106px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: COLORS.mutedForeground,
                }}
              >
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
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
                    key={week[0]?.x ?? `w-${wIdx}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "3.5px",
                    }}
                  >
                    {week.map((day) => (
                      <div
                        key={day.x}
                        style={{
                          width: "12px",
                          height: "12px",
                          borderRadius: "3px",
                          backgroundColor: resolveHeatmapCellColor(day),
                        }}
                      />
                    ))}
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
                height: "106px",
                fontSize: "16px",
                color: COLORS.mutedForeground,
              }}
            >
              {recap.warnings[0] ?? "Daily public contribution grid summary"}
            </div>
          )}
        </div>

        {/* 3-Column Highlight Strip with Icons matching result_modal.png */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: COLORS.panelBg,
            border: `1.5px solid ${COLORS.border}`,
            borderRadius: "20px",
            padding: "14px 20px",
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
                gap: "12px",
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
                    fontSize: "20px",
                    fontWeight: 700,
                    color: COLORS.foreground,
                  }}
                >
                  {h.title}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "13px",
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

        {/* Centered Attribution safely tucked between corner wildflowers */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            alignSelf: "center",
            gap: "10px",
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
          <span>{truncateText(canonicalUrl.replace(/^https?:\/\//, ""), 34)}</span>
          <span>·</span>
          <span>{`Generated ${generatedDate} · Independent of GitHub, Inc.`}</span>
        </div>
      </div>
    </div>
  )
}

export const RENDER_EXPORT_SIZE = {
  width: EXPORT_LIMITS.squareWidth,
  height: EXPORT_LIMITS.squareHeight,
} as const
