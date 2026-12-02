import "server-only"

import { EXPORT_LIMITS } from "@/config/limits"
import type { Metric, Recap } from "@/features/wrapped"

export interface ExportCardRenderInput {
  recap: Recap
  size: "square"
  canonicalUrl: string
}

const COLORS = {
  cream: "#EAEBD0",
  card: "#F5F5E3",
  muted: "#E1E2C9",
  border: "#CACBB3",
  foreground: "#29251F",
  mutedForeground: "#4A473B",
  deepRed: "#AF3E3E",
  red: "#CD5656",
  coral: "#DA6C6C",
  accentBg: "#F0D0C1",
  accentFg: "#702626",
  white: "#FFFFFF",
} as const

function pickMetric(metrics: readonly Metric[], id: string): Metric | undefined {
  return metrics.find((metric) => metric.id === id)
}

function formatStat(metric: Metric | undefined): string {
  if (!metric || metric.value === null) {
    return "Unavailable"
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

/**
 * Pure server-only Satori / Next ImageResponse markup template for 1080x1080 PNG summary cards.
 * Uses semantic Yearbits brand hex tokens and flexbox layout only (no remote image fetches or client motion).
 */
export function buildSquareExportElement({
  recap,
  canonicalUrl,
}: ExportCardRenderInput) {
  const annual = pickMetric(recap.metrics, "annual-contributions")
  const activeDays = pickMetric(recap.metrics, "active-days")
  const longestStreak = pickMetric(recap.metrics, "longest-streak")
  const consistency = pickMetric(recap.metrics, "consistency")
  const eligibleDays = pickMetric(recap.metrics, "eligible-days")
  const commits = pickMetric(recap.metrics, "commit-contributions")
  const prs = pickMetric(recap.metrics, "pull-requests-opened")

  const displayName = truncateText(recap.profile.displayName || recap.profile.username, 30)
  const usernameLine = `@${truncateText(recap.profile.username, 32)}`
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const coverageText = formatCoverageText(recap)
  const generatedDate = recap.generatedAt.slice(0, 10)
  const monthlyPoints = recap.series.monthly?.points ?? []
  const maxMonthVal = monthlyPoints.reduce(
    (max, point) => (typeof point.y === "number" && point.y > max ? point.y : max),
    0
  )

  const kpis = [
    {
      label: "Contributions",
      value: formatStat(annual),
      sub: annual?.coverage === "partial" ? "observed" : "public UTC",
    },
    {
      label: "Active Days",
      value: formatStat(activeDays),
      sub: "days active",
    },
    {
      label: "Longest Streak",
      value:
        longestStreak && typeof longestStreak.value === "number"
          ? `${formatStat(longestStreak)}d`
          : formatStat(longestStreak),
      sub: "consecutive",
    },
    consistency && consistency.value !== null
      ? {
          label: "Consistency",
          value: `${formatStat(consistency)}%`,
          sub: "of eligible days",
        }
      : {
          label: "Eligible Days",
          value: formatStat(eligibleDays),
          sub: "UTC elapsed",
        },
    {
      label: "Commits",
      value: formatStat(commits),
      sub: "commit events",
    },
    {
      label: "PRs Opened",
      value: formatStat(prs),
      sub: "authored",
    },
  ]

  return (
    <div
      style={{
        width: `${EXPORT_LIMITS.squareWidth}px`,
        height: `${EXPORT_LIMITS.squareHeight}px`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: COLORS.cream,
        color: COLORS.foreground,
        padding: "56px",
        fontFamily: "Geist, sans-serif",
      }}
    >
      {/* Main elevated card frame */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          backgroundColor: COLORS.card,
          border: `3px solid ${COLORS.border}`,
          borderRadius: "36px",
          padding: "44px",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {/* Pixel Yearbits geometric mark */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "3px",
                padding: "8px",
                borderRadius: "12px",
                backgroundColor: COLORS.muted,
                border: `2px solid ${COLORS.border}`,
              }}
            >
              <div style={{ display: "flex", gap: "3px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: COLORS.deepRed }} />
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: COLORS.coral }} />
              </div>
              <div style={{ display: "flex", gap: "3px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: COLORS.red }} />
                <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: COLORS.deepRed }} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: "28px", fontWeight: 700, color: COLORS.foreground }}>
                yearbits.
              </div>
              <div style={{ fontSize: "16px", color: COLORS.mutedForeground }}>
                Public GitHub Recap
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                backgroundColor: COLORS.accentBg,
                color: COLORS.accentFg,
                border: `2px solid ${COLORS.coral}`,
                borderRadius: "999px",
                padding: "8px 20px",
                fontSize: "18px",
                fontWeight: 700,
              }}
            >
              {coverageText}
            </div>
            <div
              style={{
                display: "flex",
                backgroundColor: COLORS.deepRed,
                color: COLORS.white,
                borderRadius: "999px",
                padding: "8px 24px",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              {String(recap.period.year)}
            </div>
          </div>
        </div>

        {/* Profile identity banner */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: COLORS.cream,
            border: `2px solid ${COLORS.border}`,
            borderRadius: "24px",
            padding: "24px 28px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "84px",
                height: "84px",
                borderRadius: "22px",
                backgroundColor: COLORS.deepRed,
                color: COLORS.white,
                fontSize: "34px",
                fontWeight: 700,
              }}
            >
              {initials}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div style={{ display: "flex", fontSize: "36px", fontWeight: 700, color: COLORS.foreground }}>
                {displayName}
              </div>
              <div style={{ display: "flex", fontSize: "22px", color: COLORS.mutedForeground }}>
                {`${usernameLine} · UTC ${recap.period.start.slice(0, 10)} – ${recap.period.asOf.slice(0, 10)}`}
              </div>
            </div>
          </div>
        </div>

        {/* Metric tiles (2 rows x 3 columns via flex wrap) */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "18px",
          }}
        >
          {kpis.map((item) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                width: "272px",
                backgroundColor: COLORS.cream,
                border: `2px solid ${COLORS.border}`,
                borderRadius: "20px",
                padding: "20px 22px",
              }}
            >
              <div style={{ fontSize: "18px", color: COLORS.mutedForeground }}>
                {item.label}
              </div>
              <div
                style={{
                  fontSize: "38px",
                  fontWeight: 700,
                  color: COLORS.deepRed,
                  marginTop: "6px",
                }}
              >
                {item.value}
              </div>
              <div style={{ fontSize: "15px", color: COLORS.mutedForeground, marginTop: "4px" }}>
                {item.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Monthly cadence mini bar strip */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: COLORS.cream,
            border: `2px solid ${COLORS.border}`,
            borderRadius: "20px",
            padding: "20px 24px",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ fontSize: "18px", fontWeight: 700, color: COLORS.foreground }}>
              Monthly Public Cadence (UTC)
            </div>
            <div style={{ fontSize: "16px", color: COLORS.mutedForeground }}>
              {recap.warnings.length > 0 ? truncateText(recap.warnings[0], 54) : "Verified public calendar events"}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              height: "92px",
              gap: "10px",
            }}
          >
            {(monthlyPoints.length > 0
              ? monthlyPoints
              : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
                  (m) => ({ x: m, y: 0 })
                )
            ).map((point) => {
              const val = typeof point.y === "number" ? point.y : 0
              const barHeight =
                maxMonthVal > 0 ? Math.max(8, Math.round((val / maxMonthVal) * 64)) : 8
              const barColor =
                point.y === null
                  ? COLORS.muted
                  : val === maxMonthVal && val > 0
                    ? COLORS.deepRed
                    : val > 0
                      ? COLORS.red
                      : COLORS.border

              return (
                <div
                  key={point.x}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "6px",
                    width: "60px",
                  }}
                >
                  <div
                    style={{
                      width: "28px",
                      height: `${barHeight}px`,
                      borderRadius: "6px",
                      backgroundColor: barColor,
                    }}
                  />
                  <div style={{ fontSize: "14px", color: COLORS.mutedForeground }}>
                    {point.x}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Attribution and timestamp footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "16px",
            color: COLORS.mutedForeground,
          }}
        >
          <div style={{ display: "flex" }}>
            {truncateText(canonicalUrl.replace(/^https?:\/\//, ""), 52)}
          </div>
          <div style={{ display: "flex" }}>
            {`Generated ${generatedDate} · Independent of GitHub, Inc.`}
          </div>
        </div>
      </div>
    </div>
  )
}

export const RENDER_EXPORT_SIZE = {
  width: EXPORT_LIMITS.squareWidth,
  height: EXPORT_LIMITS.squareHeight,
} as const

