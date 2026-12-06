/* eslint-disable @next/next/no-img-element */
import "server-only"

import type { CSSProperties } from "react"
import fs from "node:fs"
import path from "node:path"

import {
  alignCalendarWeeks,
  computeCommitDensityPercent,
  computeWeekMonthLabels,
} from "@/components/ui/heatmap"
import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import { EXPORT_LIMITS } from "@/config/limits"
import type { Metric, Recap } from "@/features/wrapped"
import {
  formatHour12,
  normalizeTimezone,
  rebucketTimestampsByTimezone,
} from "@/lib/timezone"

import {
  ExportArt,
  getExportPalette,
  loadExportArtwork,
} from "./render-image-artwork"

export interface ExportCardRenderInput {
  recap: Recap
  size: "square"
  canonicalUrl: string
  avatarDataUri?: string
  timezone?: string
}

interface CachedAssets {
  logoDataUri: string
  artwork: ReturnType<typeof loadExportArtwork>
  fonts: {
    name: string
    data: ArrayBuffer
    weight: 400 | 600 | 700 | 800
    style: "normal"
  }[]
}

let cachedAssets: CachedAssets | null = null
const COLORS = getExportPalette()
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
    artwork: loadExportArtwork(root),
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
    parsed.port ||
    parsed.username ||
    parsed.password ||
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
    if (
      !response.ok ||
      !response.body ||
      Number(response.headers.get("content-length")) > avatarMaxBytes
    ) {
      return undefined
    }
    const contentType = response.headers
      .get("content-type")
      ?.split(";")[0]
      ?.trim()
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

function pickMetric(
  metrics: readonly Metric[],
  id: string
): Metric | undefined {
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
    return recap.period.isYearToDate
      ? "Year to Date · Partial"
      : "Partial Coverage"
  }
  return recap.period.isYearToDate
    ? "Year to Date (UTC)"
    : "Complete Year (UTC)"
}

type KpiIconKind = "code" | "commit" | "pr" | "calendar" | "flame" | "award"
type HighlightIconKind = "trophy" | "trend" | "target"

function renderKpiIcon(kind: KpiIconKind, color: string) {
  switch (kind) {
    case "code":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m18 16 4-4-4-4" />
          <path d="m6 8-4 4 4 4" />
          <path d="m14.5 4-5 16" />
        </svg>
      )
    case "commit":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <line x1="3" x2="9" y1="12" y2="12" />
          <line x1="15" x2="21" y1="12" y2="12" />
        </svg>
      )
    case "pr":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="18" cy="18" r="3" />
          <circle cx="6" cy="6" r="3" />
          <path d="M13 6h3a2 2 0 0 1 2 2v7" />
          <line x1="6" x2="6" y1="9" y2="21" />
        </svg>
      )
    case "calendar":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
          <path d="m9 16 2 2 4-4" />
        </svg>
      )
    case "flame":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      )
    case "award":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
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
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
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
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      )
    case "target":
      return (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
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
        overview.publicContributions === null
          ? null
          : `${overview.publicContributions.toLocaleString("en-US")} public contributions`,
        overview.privateContributions === null
          ? null
          : `${overview.privateContributions.toLocaleString("en-US")} private contributions`,
      ]
        .filter(Boolean)
        .join(" · ") || "Includes authorized private activity"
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
  const nameFontSize =
    displayName.length > 70 ? 19 : displayName.length > 27 ? 24 : 32
  const usernameLine = `@${recap.profile.username}`
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const coverageText = formatCoverageText(recap)
  const generatedDate = recap.generatedAt.slice(0, 10)
  const dailyPoints = recap.series.daily?.points ?? []
  const weeks = alignCalendarWeeks(dailyPoints)
  const monthLabels = computeWeekMonthLabels(weeks)
  const personalityLabel = recap.insights?.personality?.label
  const commitTime = recap.insights?.commitTime
  const timezone = normalizeTimezone(input.timezone, commitTime?.timezone)
  const rhythm =
    commitTime?.authoredTimestamps.length && timezone !== commitTime.timezone
      ? rebucketTimestampsByTimezone(commitTime.authoredTimestamps, timezone)
      : commitTime
  const peakHour = rhythm?.mostActiveHour
  const topRepo = recap.insights?.repositories?.topRepositories.find(
    (repository) => repository.visibility === "public"
  )?.nameWithOwner
  const cleanCanonical = canonicalUrl.replace(/^https?:\/\//, "")

  const hero = formatStat(annual)
  const cards = [
    {
      label: "Commits",
      value: formatStat(commits),
      icon: "commit",
      tone: "blue",
    },
    {
      label: "Active Days",
      value: formatStat(activeDays),
      icon: "calendar",
      tone: "sage",
    },
    {
      label: "Pull Requests",
      value: formatStat(prs),
      icon: "pr",
      tone: "gold",
    },
    {
      label: "Longest Streak",
      value:
        typeof longestStreak?.value === "number" &&
        longestStreak.coverage !== "unavailable"
          ? `${formatStat(longestStreak)} days`
          : formatStat(longestStreak),
      icon: "flame",
      tone: "rose",
    },
    {
      label: personalityLabel ? "Developer Archetype" : "Pull Request Reviews",
      value: personalityLabel ?? formatStat(prReviews),
      icon: "award",
      tone: "paper",
    },
  ] as const

  const highlights = [
    {
      title:
        consistency && formatStat(consistency) !== "—"
          ? `${formatStat(consistency)}% Active`
          : `${formatStat(prReviews)} Reviews`,
      label:
        consistency && formatStat(consistency) !== "—"
          ? "Year consistency"
          : "Pull request reviews",
      icon: "trophy",
      tone: "gold",
    },
    {
      title: formatStat(favoriteWeekday),
      label: "Most active weekday (UTC)",
      icon: "trend",
      tone: "sage",
    },
    {
      title:
        rhythm && peakHour
          ? formatHour12(peakHour.hour)
          : formatStat(busiestMonth),
      label:
        rhythm && peakHour
          ? `Peak commit hour · ${rhythm.timezone}`
          : "Most active month (UTC)",
      icon: "target",
      tone: "rose",
    },
  ] as const

  return (
    <div
      style={{
        ...position(
          0,
          0,
          EXPORT_LIMITS.squareWidth,
          EXPORT_LIMITS.squareHeight
        ),
        position: "relative",
        overflow: "hidden",
        backgroundColor: COLORS.paper,
        fontFamily: "Plus Jakarta Sans",
        color: COLORS.foreground,
      }}
    >
      <ExportArt
        assets={assets.artwork}
        name="sunrise-lake"
        left={364}
        top={152}
        width={741}
      />
      <ExportArt
        assets={assets.artwork}
        name="sakura-top-left"
        left={-8}
        top={-13}
        width={295}
      />
      <ExportArt
        assets={assets.artwork}
        name="sakura-top-right"
        left={838}
        top={-14}
        width={253}
      />
      <ExportArt
        assets={assets.artwork}
        name="petal-overlay"
        left={808}
        top={108}
        width={74}
      />
      <div style={{ ...position(0, 927, 788, 153), overflow: "hidden" }}>
        <ExportArt
          assets={assets.artwork}
          name="garden-path"
          left={-54}
          top={0}
          width={1188}
        />
      </div>
      <ExportArt
        assets={assets.artwork}
        name="sleeping-cat-garden"
        left={-11}
        top={889}
        width={270}
      />
      <ExportArt
        assets={assets.artwork}
        name="lantern-garden"
        left={728}
        top={907}
        width={377}
      />

      <div
        style={{
          ...position(0, 18, 1080, 36),
          justifyContent: "center",
          alignItems: "center",
          gap: 8,
          fontFamily: "Outfit",
          fontSize: 33,
          fontWeight: 800,
          color: COLORS.deepRed,
        }}
      >
        <img src={assets.logoDataUri} alt="" width={33} height={33} />
        <span>yearbits.</span>
      </div>
      <div
        style={{
          ...position(0, 58, 1080, 74),
          justifyContent: "center",
          alignItems: "center",
          gap: 14,
          fontFamily: "Outfit",
          fontSize: 65,
          fontWeight: 800,
        }}
      >
        <span>Your</span>
        <span style={{ color: COLORS.deepRed }}>{recap.period.year}</span>
        <span>Yearbits</span>
      </div>
      <div
        style={{ ...position(387, 141, 306, 2), backgroundColor: COLORS.coral }}
      />

      <div
        style={{ ...position(40, 151, 635, 87), gap: 16, alignItems: "center" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            width: 82,
            height: 82,
            flexShrink: 0,
            overflow: "hidden",
            borderRadius: 22,
            backgroundColor: COLORS.light,
            border: `2px solid ${COLORS.infoBg}`,
            boxShadow: `0 4px 8px ${COLORS.shadow}`,
            color: COLORS.deepRed,
            fontFamily: "Outfit",
            fontSize: 32,
            fontWeight: 800,
          }}
        >
          {avatarDataUri ? (
            <img src={avatarDataUri} alt="" width={78} height={78} />
          ) : (
            initials
          )}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            minWidth: 0,
            gap: 3,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {renderGitHubMark()}
            <span
              style={{
                fontFamily: "Outfit",
                fontWeight: 800,
                fontSize: nameFontSize,
                lineHeight: 1.05,
                maxWidth: 500,
                maxHeight: 56,
                overflow: "hidden",
                overflowWrap: "break-word",
              }}
            >
              {displayName}
            </span>
          </div>
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            {`${usernameLine} · ${recap.period.start.slice(0, 10)} – ${recap.period.asOf.slice(0, 10)} (UTC)`}
          </span>
          {ownerBreakdown && (
            <span style={{ fontSize: 13, fontWeight: 700 }}>
              {ownerBreakdown}
            </span>
          )}
        </div>
      </div>

      <div
        style={{
          ...position(28, 255, 454, 186),
          ...tactile(COLORS.hero, COLORS.deepRed),
        }}
      >
        <ExportArt
          assets={assets.artwork}
          name="contribution-emblem"
          left={8}
          top={31}
          width={143}
        />
        <div
          style={{
            ...position(148, 13, 294, 154),
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <span style={{ fontFamily: "Outfit", fontSize: 26, fontWeight: 700 }}>
            Total Contributions
          </span>
          <span
            style={{
              color: COLORS.deepRed,
              fontFamily: "Outfit",
              fontSize: Math.min(114, Math.floor(545 / hero.length)),
              fontWeight: 800,
              lineHeight: 1.04,
              whiteSpace: "nowrap",
            }}
          >
            {hero}
          </span>
        </div>
      </div>

      {cards.map((card, index) => {
        const upper = index < 2
        const width = upper ? 274 : index === 4 ? 348 : 324
        const left = upper ? 494 + index * 284 : [28, 364, 700][index - 2]
        const colors = metricTones[card.tone]
        return (
          <div
            key={card.label}
            style={{
              ...position(left, upper ? 339 : 455, width, upper ? 102 : 103),
              ...tactile(COLORS[card.tone], colors.edge),
              alignItems: "center",
              gap: 14,
              padding: "0 16px",
            }}
          >
            <div style={iconTile(colors.tile, 54)}>
              {renderKpiIcon(card.icon, colors.ink)}
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", minWidth: 0 }}
            >
              <span
                style={{
                  fontFamily: "Outfit",
                  fontWeight: 800,
                  fontSize: card.value.length > 15 ? 24 : 34,
                  lineHeight: 1.08,
                  overflowWrap: "break-word",
                }}
              >
                {card.value}
              </span>
              <span style={{ fontSize: 16, fontWeight: 600 }}>
                {card.label}
              </span>
            </div>
          </div>
        )
      })}

      <ExportCalendar
        weeks={weeks}
        monthLabels={monthLabels}
        coverage={coverageText}
        topRepo={topRepo}
      />

      <div
        style={{
          ...position(28, 794, 1020, 87),
          ...tactile(COLORS.panel),
          alignItems: "center",
          padding: "0 16px",
        }}
      >
        {highlights.map((item, index) => {
          const tone = metricTones[item.tone]
          return (
            <div
              key={item.icon}
              style={{
                display: "flex",
                flex: 1,
                minWidth: 0,
                alignItems: "center",
                padding: "0 12px",
                gap: 13,
                ...(index ? { borderLeft: `1px solid ${COLORS.edge}` } : {}),
              }}
            >
              <div style={iconTile(tone.tile, 49)}>
                {renderHighlightIcon(item.icon, tone.ink)}
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontFamily: "Outfit",
                    fontWeight: 800,
                    fontSize: 27,
                    lineHeight: 1.1,
                  }}
                >
                  {item.title}
                </span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    overflowWrap: "break-word",
                  }}
                >
                  {item.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div
        style={{
          ...position(0, 1005, 1080, 54),
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            ...tactile(COLORS.panel),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            borderRadius: 18,
            gap: 2,
            maxWidth: 900,
            padding: "5px 20px 7px",
            textAlign: "center",
            fontWeight: 600,
          }}
        >
          <span style={{ fontSize: 13, overflowWrap: "break-word" }}>
            {cleanCanonical}
          </span>
          <span
            style={{ fontSize: 11, color: COLORS.muted }}
          >{`Generated ${generatedDate} · Yearbits`}</span>
        </div>
      </div>
    </div>
  )
}

function position(
  left: number,
  top: number,
  width: number,
  height: number
): CSSProperties {
  return { display: "flex", position: "absolute", left, top, width, height }
}

function tactile(
  backgroundColor: string,
  edge: string = COLORS.edge
): CSSProperties {
  return {
    backgroundColor,
    border: `2px solid ${edge}`,
    borderRadius: 23,
    borderBottomWidth: 5,
    boxShadow: `inset 0 2px 1px ${COLORS.light}, inset 0 -2px 2px ${COLORS.shadow}, 0 5px 9px ${COLORS.shadow}`,
  }
}

function iconTile(backgroundColor: string, size: number): CSSProperties {
  return {
    ...tactile(backgroundColor, COLORS.shadow),
    display: "flex",
    width: size,
    height: size,
    borderRadius: 14,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  }
}

const metricTones = {
  blue: { edge: COLORS.infoBg, tile: COLORS.infoBg, ink: COLORS.info },
  sage: { edge: COLORS.successBg, tile: COLORS.successBg, ink: COLORS.success },
  gold: { edge: COLORS.edge, tile: COLORS.warningBg, ink: COLORS.warning },
  rose: { edge: COLORS.coral, tile: COLORS.rose, ink: COLORS.deepRed },
  paper: { edge: COLORS.edge, tile: COLORS.hero, ink: COLORS.deepRed },
}

export const RENDER_EXPORT_SIZE = {
  width: EXPORT_LIMITS.squareWidth,
  height: EXPORT_LIMITS.squareHeight,
} as const

function ExportCalendar({
  weeks,
  monthLabels,
  coverage,
  topRepo,
}: {
  weeks: ReturnType<typeof alignCalendarWeeks>
  monthLabels: string[]
  coverage: string
  topRepo?: string
}) {
  const gap = 3
  const cell = 13
  const step = Math.min(22, Math.floor(917 / Math.max(weeks.length, 1)))
  const max = Math.max(
    0,
    ...weeks.flatMap((week) => week.map((day) => day?.y ?? 0))
  )
  const hasState = (state: "unknown" | "future") =>
    weeks.some((week) =>
      week.some(
        (day) =>
          day &&
          (day.level === state ||
            (state === "unknown" && day.y === null && day.level !== "future"))
      )
    )
  const swatch = (backgroundColor: string) => ({
    width: cell,
    height: cell,
    borderRadius: 3,
    backgroundColor,
    flexShrink: 0,
  })
  return (
    <div
      style={{
        ...position(28, 578, 1020, 198),
        ...tactile(COLORS.panel),
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      <div
        style={{
          ...position(18, 10, 977, 20),
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontFamily: "Outfit", fontSize: 17, fontWeight: 700 }}>
          Contribution Calendar
        </span>
        <span style={{ color: COLORS.muted }}>{coverage}</span>
      </div>
      {weeks.length ? (
        <>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, row) => (
            <span
              key={day}
              style={{
                ...position(21, 58 + row * (cell + gap), 41, cell),
                fontSize: 11,
                lineHeight: 1,
              }}
            >
              {day}
            </span>
          ))}
          {weeks.map((week, index) => (
            <div
              key={week.find(Boolean)?.x ?? index}
              style={{
                ...position(67 + index * step, 35, cell, 132),
                flexDirection: "column",
                gap,
              }}
            >
              <span style={{ width: 35, height: 20, fontWeight: 700 }}>
                {monthLabels[index] ?? ""}
              </span>
              {week.map((day, row) => (
                <div
                  key={day?.x ?? row}
                  style={
                    day
                      ? swatch(
                          day.level === "future"
                            ? COLORS.future
                            : day.level === "unknown" || day.y === null
                              ? COLORS.unknown
                              : contributionColor(day.y, max)
                        )
                      : { width: cell, height: cell, flexShrink: 0 }
                  }
                />
              ))}
            </div>
          ))}
        </>
      ) : (
        <span
          style={{ ...position(20, 81, 975, 24), justifyContent: "center" }}
        >
          Daily contribution calendar unavailable
        </span>
      )}
      <div
        style={{
          ...position(19, 169, 976, 20),
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <span
          style={{
            maxWidth: 545,
            fontSize: topRepo && topRepo.length > 54 ? 10 : 13,
            overflowWrap: "break-word",
          }}
        >
          {topRepo ? `Top repository: ${topRepo}` : "Sun–Sat · UTC"}
        </span>
        {weeks.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexShrink: 0,
            }}
          >
            <span>Less</span>
            {COLORS.heatmap.map((color) => (
              <div key={color} style={swatch(color)} />
            ))}
            <span>More</span>
            {hasState("unknown") && (
              <>
                <div style={swatch(COLORS.unknown)} />
                <span>Unknown</span>
              </>
            )}
            {hasState("future") && (
              <>
                <div style={swatch(COLORS.future)} />
                <span>Future</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function contributionColor(count: number, max: number): string {
  const density = (computeCommitDensityPercent(count, max) / 100) * 4
  const index = Math.floor(density)
  const start = COLORS.heatmap[index]
  const end = COLORS.heatmap[Math.min(index + 1, 4)]
  return (
    "#" +
    [1, 3, 5]
      .map((offset) => {
        const a = Number.parseInt(start.slice(offset, offset + 2), 16)
        const b = Number.parseInt(end.slice(offset, offset + 2), 16)
        return Math.round(a + (b - a) * (density - index))
          .toString(16)
          .padStart(2, "0")
      })
      .join("")
  )
}
