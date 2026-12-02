import type { Metric, Recap, SeriesPoint } from "@/features/wrapped"

export interface VideoExportProgress {
  percent: number
  label: string
}

export interface ExportStoryVideoOptions {
  recap: Recap
  appBaseUrl?: string
  signal?: AbortSignal
  onProgress?: (progress: VideoExportProgress) => void
}

export interface ExportStoryVideoResult {
  blob: Blob
  filename: string
  mimeType: string
}

const VIDEO_SIZE = 1080
const FPS = 30
const TOTAL_DURATION_MS = 13_500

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
] as const

const PETAL_SEEDS = Array.from({ length: 14 }, (_, idx) => ({
  startX: 520 + ((idx * 137) % 480),
  startY: -40 - ((idx * 61) % 240),
  vx: -38 - ((idx * 19) % 34),
  vy: 64 + ((idx * 23) % 52),
  size: 8 + (idx % 4) * 2.5,
  phase: idx * 0.7,
}))

interface VideoSemanticPalette {
  cream: string
  card: string
  border: string
  shadowElevation: string
  ink: string
  mutedInk: string
  primary: string
  primaryForeground: string
  red: string
  coral: string
  accentBg: string
  accentFg: string
  infoBg: string
  infoFg: string
  warningBg: string
  warningFg: string
  successBg: string
  successFg: string
  heatmap0: string
  heatmap1: string
  heatmap2: string
  heatmap3: string
  heatmap4: string
}

function readSemanticVideoPalette(): VideoSemanticPalette {
  const styles = getComputedStyle(document.documentElement)
  const token = (name: string) => styles.getPropertyValue(name).trim() || "CanvasText"

  return {
    cream: token("--brand-cream"),
    card: token("--card"),
    border: token("--border"),
    shadowElevation: token("--shadow-elevation"),
    ink: token("--foreground"),
    mutedInk: token("--muted-foreground"),
    primary: token("--primary"),
    primaryForeground: token("--primary-foreground"),
    red: token("--brand-red"),
    coral: token("--brand-coral"),
    accentBg: token("--accent"),
    accentFg: token("--accent-foreground"),
    infoBg: token("--status-info-bg"),
    infoFg: token("--status-info-foreground"),
    warningBg: token("--status-warning-bg"),
    warningFg: token("--status-warning-foreground"),
    successBg: token("--status-success-bg"),
    successFg: token("--status-success-foreground"),
    heatmap0: token("--heatmap-0"),
    heatmap1: token("--heatmap-1"),
    heatmap2: token("--heatmap-2"),
    heatmap3: token("--heatmap-3"),
    heatmap4: token("--heatmap-4"),
  }
}

export function supportsClientVideoExport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false
  }
  if (typeof MediaRecorder === "undefined") {
    return false
  }
  const proto = HTMLCanvasElement.prototype as HTMLCanvasElement & {
    captureStream?: (frameRate?: number) => MediaStream
  }
  return typeof proto.captureStream === "function"
}

function selectSupportedVideoMimeType(): {
  mimeType: string
  ext: "mp4" | "webm"
} {
  const candidates: { mimeType: string; ext: "mp4" | "webm" }[] = [
    { mimeType: "video/mp4;codecs=avc1.42E01E", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ]
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder !== "undefined" &&
      typeof MediaRecorder.isTypeSupported === "function" &&
      MediaRecorder.isTypeSupported(candidate.mimeType)
    ) {
      return candidate
    }
  }
  return { mimeType: "video/webm", ext: "webm" }
}

function loadImage(
  src: string,
  crossOrigin?: string
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    if (crossOrigin) {
      img.crossOrigin = crossOrigin
    }
    const timer = window.setTimeout(() => resolve(null), 4000)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    img.src = src
  })
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return 1 - Math.pow(1 - clamped, 3)
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t))
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function fillPanel(
  ctx: CanvasRenderingContext2D,
  palette: VideoSemanticPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save()
  ctx.globalAlpha = 0.92
  drawRoundedRect(ctx, x, y, w, h, radius)
  ctx.fillStyle = palette.card
  ctx.fill()
  ctx.restore()

  drawRoundedRect(ctx, x, y, w, h, radius)
  ctx.strokeStyle = palette.border
  ctx.lineWidth = 2
  ctx.stroke()
}

function pickMetric(metrics: readonly Metric[], id: string): Metric | undefined {
  return metrics.find((m) => m.id === id)
}

function formatNumber(val: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: Number.isInteger(val) ? 0 : 1,
  }).format(val)
}

function resolveHeatColor(
  point: SeriesPoint,
  palette: VideoSemanticPalette
): string {
  const lvl =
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

  switch (lvl) {
    case 0:
      return palette.heatmap0
    case 1:
      return palette.heatmap1
    case 2:
      return palette.heatmap2
    case 3:
      return palette.heatmap3
    case 4:
      return palette.heatmap4
    default:
      return palette.heatmap0
  }
}

/**
 * Renders the multi-scene Yearbits Recap on an HTML5 Canvas with real pixel-art artwork,
 * animated blossom petals, kinetic counters, heatmap wave reveal, monthly cadence bars,
 * and summary lockup, encoding it cleanly via MediaRecorder on the client.
 */
export async function exportStoryVideo({
  recap,
  appBaseUrl,
  signal,
  onProgress,
}: ExportStoryVideoOptions): Promise<ExportStoryVideoResult> {
  if (!supportsClientVideoExport()) {
    throw new Error("Video recording is not supported in this browser.")
  }

  onProgress?.({ percent: 4, label: "Loading living artwork..." })

  if (typeof document.fonts !== "undefined" && document.fonts.ready) {
    await document.fonts.ready
  }

  const palette = readSemanticVideoPalette()

  const [bgImg, devImg, logoImg, avatarImg] = await Promise.all([
    loadImage("/assets/home/yearbits-modal-background-export.png"),
    loadImage("/assets/home/yearbits-modal-developer.svg"),
    loadImage("/assets/logos/logo_icon.png"),
    recap.profile.avatarUrl
      ? loadImage(recap.profile.avatarUrl, "anonymous")
      : Promise.resolve(null),
  ])

  if (signal?.aborted) {
    throw new DOMException("Video export canceled", "AbortError")
  }

  const canvas = document.createElement("canvas")
  canvas.width = VIDEO_SIZE
  canvas.height = VIDEO_SIZE
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    throw new Error("Unable to initialize 2D canvas for video export.")
  }

  const { mimeType, ext } = selectSupportedVideoMimeType()
  const safeUsername = recap.profile.username
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "")
  const filename = `yearbits-${safeUsername || "profile"}-${recap.period.year}.${ext}`

  const stream = canvas.captureStream(FPS)
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  })
  const chunks: BlobPart[] = []

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data)
    }
  }

  const completionPromise = new Promise<ExportStoryVideoResult>(
    (resolve, reject) => {
      recorder.onerror = () => {
        reject(new Error("Browser failed while encoding story video."))
      }
      recorder.onstop = () => {
        for (const track of stream.getTracks()) {
          track.stop()
        }
        if (signal?.aborted) {
          reject(new DOMException("Video export canceled", "AbortError"))
          return
        }
        resolve({
          blob: new Blob(chunks, { type: mimeType }),
          filename,
          mimeType,
        })
      }
    }
  )

  const headingFont = '"Outfit", system-ui, sans-serif'
  const bodyFont = '"Plus Jakarta Sans", system-ui, sans-serif'

  const annual = Number(
    pickMetric(recap.metrics, "annual-contributions")?.value ?? 0
  )
  const commits = Number(
    pickMetric(recap.metrics, "commit-contributions")?.value ?? 0
  )
  const prs = Number(
    pickMetric(recap.metrics, "pull-requests-opened")?.value ?? 0
  )
  const activeDays = Number(
    pickMetric(recap.metrics, "active-days")?.value ?? 0
  )
  const streak = Number(
    pickMetric(recap.metrics, "longest-streak")?.value ?? 0
  )
  const consistency = pickMetric(recap.metrics, "consistency")?.value
  const favoriteWeekday = pickMetric(recap.metrics, "favorite-weekday")?.value
  const busiestMonth = pickMetric(recap.metrics, "busiest-month")?.value

  const dailyPoints = recap.series.daily?.points ?? []
  const weeks: SeriesPoint[][] = []
  for (let i = 0; i < dailyPoints.length; i += 7) {
    weeks.push(dailyPoints.slice(i, i + 7))
  }
  const clippedWeeks = weeks.slice(0, 53)
  const monthlyPoints = recap.series.monthly?.points ?? []
  const maxMonth = Math.max(
    1,
    ...monthlyPoints.map((p) => (typeof p.y === "number" ? p.y : 0))
  )

  const cleanHost =
    appBaseUrl?.replace(/^https?:\/\//, "").replace(/\/+$/, "") ||
    window.location.host ||
    "yearbits.app"

  const renderFrame = (elapsedMs: number) => {
    const tSec = elapsedMs / 1000
    const frameX = 44
    const frameY = 44
    const frameW = 992
    const frameH = 992

    // Outer brand cream canvas
    ctx.fillStyle = palette.cream
    ctx.fillRect(0, 0, VIDEO_SIZE, VIDEO_SIZE)

    // Modal frame shadow
    ctx.save()
    ctx.shadowColor = palette.shadowElevation
    ctx.shadowBlur = 32
    ctx.shadowOffsetY = 12
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 36)
    ctx.fillStyle = palette.card
    ctx.fill()
    ctx.restore()

    ctx.save()
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 36)
    ctx.clip()

    if (bgImg) {
      ctx.drawImage(bgImg, frameX, frameY, frameW, frameH)
    } else {
      ctx.fillStyle = palette.card
      ctx.fillRect(frameX, frameY, frameW, frameH)
    }

    // Subtle pulsing warm sun glow using warningBg token + globalAlpha
    ctx.save()
    ctx.globalAlpha = 0.18 + 0.1 * Math.sin(tSec * 1.8)
    ctx.beginPath()
    ctx.arc(690, 260, 110, 0, Math.PI * 2)
    ctx.fillStyle = palette.warningBg
    ctx.fill()
    ctx.restore()

    // Ambient falling sakura petals
    for (const petal of PETAL_SEEDS) {
      const cycle = ((tSec + petal.phase) % 7.5) / 7.5
      const px = frameX + petal.startX + petal.vx * cycle * 7.5
      const py = frameY + petal.startY + petal.vy * cycle * 6.5
      const alpha = Math.sin(cycle * Math.PI) * 0.85
      if (alpha > 0.05) {
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(tSec * 1.4 + petal.phase)
        ctx.fillStyle = alpha > 0.45 ? palette.red : palette.coral
        ctx.globalAlpha = alpha
        drawRoundedRect(
          ctx,
          -petal.size / 2,
          -petal.size / 3,
          petal.size,
          petal.size * 0.65,
          3
        )
        ctx.fill()
        ctx.restore()
      }
    }

    // Determine active scene (0..4)
    const sceneBounds = [0, 2500, 5200, 8200, 11000, TOTAL_DURATION_MS]
    let sceneIndex = 0
    for (let i = 0; i < 5; i++) {
      if (elapsedMs >= sceneBounds[i]) {
        sceneIndex = i
      }
    }
    const sStart = sceneBounds[sceneIndex]
    const sEnd = sceneBounds[sceneIndex + 1]
    const sProg = clamp01((elapsedMs - sStart) / (sEnd - sStart))
    const enterEase = easeOutCubic(clamp01(sProg / 0.25))

    // Persistent top brand bar + progress pills
    ctx.save()
    if (logoImg) {
      ctx.drawImage(logoImg, frameX + 44, frameY + 34, 28, 28)
    }
    ctx.fillStyle = palette.primary
    ctx.font = `700 24px ${headingFont}`
    ctx.textBaseline = "middle"
    ctx.fillText("yearbits.", frameX + 80, frameY + 49)

    for (let i = 0; i < 5; i++) {
      const pillX = frameX + frameW - 230 + i * 38
      const pillY = frameY + 46
      ctx.save()
      ctx.globalAlpha = i <= sceneIndex ? 1 : 0.25
      drawRoundedRect(ctx, pillX, pillY, 30, 6, 3)
      ctx.fillStyle = i <= sceneIndex ? palette.primary : palette.mutedInk
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()

    // Scene 0: Intro
    if (sceneIndex === 0) {
      ctx.save()
      ctx.globalAlpha = enterEase
      const yShift = (1 - enterEase) * 28

      const avSize = 156
      const avX = VIDEO_SIZE / 2 - avSize / 2
      const avY = 270 + yShift
      drawRoundedRect(ctx, avX - 10, avY - 10, avSize + 20, avSize + 20, 34)
      ctx.fillStyle = palette.card
      ctx.fill()
      ctx.strokeStyle = palette.border
      ctx.lineWidth = 3
      ctx.stroke()

      ctx.save()
      drawRoundedRect(ctx, avX, avY, avSize, avSize, 26)
      ctx.clip()
      if (avatarImg) {
        ctx.drawImage(avatarImg, avX, avY, avSize, avSize)
      } else {
        ctx.fillStyle = palette.primary
        ctx.fillRect(avX, avY, avSize, avSize)
        ctx.fillStyle = palette.primaryForeground
        ctx.font = `800 54px ${headingFont}`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(
          recap.profile.username.slice(0, 2).toUpperCase() || "YB",
          VIDEO_SIZE / 2,
          avY + avSize / 2
        )
      }
      ctx.restore()

      ctx.textAlign = "center"
      ctx.fillStyle = palette.ink
      ctx.font = `800 54px ${headingFont}`
      ctx.fillText(
        `${recap.profile.displayName || recap.profile.username}'s`,
        VIDEO_SIZE / 2,
        515 + yShift
      )
      ctx.fillStyle = palette.red
      ctx.font = `800 64px ${headingFont}`
      ctx.fillText(`${recap.period.year} on GitHub`, VIDEO_SIZE / 2, 588 + yShift)

      ctx.fillStyle = palette.mutedInk
      ctx.font = `600 24px ${bodyFont}`
      ctx.fillText(
        `@${recap.profile.username} · Public Activity Story (UTC)`,
        VIDEO_SIZE / 2,
        652 + yShift
      )
      ctx.restore()
    }

    // Scene 1: Kinetic Total Contributions + Developer Vignette
    if (sceneIndex === 1) {
      ctx.save()
      const countEase = easeOutCubic(clamp01(sProg / 0.65))
      const liveTotal = Math.round(annual * countEase)
      const yShift = (1 - enterEase) * 26

      ctx.textAlign = "center"
      ctx.fillStyle = palette.mutedInk
      ctx.font = `700 24px ${bodyFont}`
      ctx.fillText("LOOK WHAT YOU BUILT", VIDEO_SIZE / 2, 230 + yShift)

      ctx.fillStyle = palette.ink
      ctx.font = `800 46px ${headingFont}`
      ctx.fillText(
        `Your ${recap.period.year} Annual Contributions`,
        VIDEO_SIZE / 2,
        282 + yShift
      )

      fillPanel(ctx, palette, 130, 340 + yShift, 820, 290, 28)

      ctx.fillStyle = palette.primary
      ctx.font = `800 124px ${headingFont}`
      ctx.fillText(formatNumber(liveTotal), VIDEO_SIZE / 2, 468 + yShift)

      ctx.fillStyle = palette.mutedInk
      ctx.font = `600 24px ${bodyFont}`
      ctx.fillText(
        `${formatNumber(commits)} commits · ${formatNumber(prs)} pull requests · ${formatNumber(activeDays)} active days`,
        VIDEO_SIZE / 2,
        568 + yShift
      )

      if (devImg) {
        ctx.drawImage(devImg, VIDEO_SIZE / 2 - 175, 650, 350, 244)
      }
      ctx.restore()
    }

    // Scene 2: Contribution Heatmap Wave Reveal
    if (sceneIndex === 2) {
      ctx.save()
      const yShift = (1 - enterEase) * 22
      ctx.textAlign = "center"
      ctx.fillStyle = palette.mutedInk
      ctx.font = `700 22px ${bodyFont}`
      ctx.fillText("EVERY DAY ACCOUNTED FOR", VIDEO_SIZE / 2, 240 + yShift)

      ctx.fillStyle = palette.ink
      ctx.font = `800 48px ${headingFont}`
      ctx.fillText(
        `${formatNumber(activeDays)} Active Days in ${recap.period.year}`,
        VIDEO_SIZE / 2,
        296 + yShift
      )

      fillPanel(ctx, palette, 94, 360 + yShift, 892, 340, 28)

      ctx.textAlign = "left"
      ctx.fillStyle = palette.mutedInk
      ctx.font = `600 15px ${bodyFont}`
      MONTH_NAMES.forEach((m, mIdx) => {
        ctx.fillText(m, 166 + mIdx * 64, 405 + yShift)
      })
      ctx.fillText("Mon", 118, 442 + yShift)
      ctx.fillText("Wed", 118, 502 + yShift)
      ctx.fillText("Fri", 118, 562 + yShift)

      const waveCol = Math.floor(
        easeOutCubic(clamp01(sProg / 0.78)) * clippedWeeks.length
      )
      clippedWeeks.forEach((week, wIdx) => {
        if (wIdx > waveCol) {
          return
        }
        ctx.globalAlpha = wIdx === waveCol ? 0.55 : 1
        week.forEach((day, dIdx) => {
          const cx = 166 + wIdx * 14.5
          const cy = 428 + dIdx * 28 + yShift
          ctx.fillStyle = resolveHeatColor(day, palette)
          drawRoundedRect(ctx, cx, cy, 11, 20, 3)
          ctx.fill()
        })
      })
      ctx.globalAlpha = 1

      ctx.textAlign = "center"
      ctx.fillStyle = palette.mutedInk
      ctx.font = `600 21px ${bodyFont}`
      ctx.fillText(
        `Longest streak: ${formatNumber(streak)} days · Consistency: ${
          typeof consistency === "number"
            ? `${formatNumber(consistency)}%`
            : "UTC verified"
        }`,
        VIDEO_SIZE / 2,
        758 + yShift
      )
      ctx.restore()
    }

    // Scene 3: Monthly Cadence Bars
    if (sceneIndex === 3) {
      ctx.save()
      const barEase = easeOutCubic(clamp01(sProg / 0.7))
      const yShift = (1 - enterEase) * 20

      ctx.textAlign = "center"
      ctx.fillStyle = palette.mutedInk
      ctx.font = `700 22px ${bodyFont}`
      ctx.fillText("MONTHLY RHYTHM", VIDEO_SIZE / 2, 236 + yShift)

      ctx.fillStyle = palette.ink
      ctx.font = `800 48px ${headingFont}`
      ctx.fillText(
        busiestMonth
          ? `Peaked in ${String(busiestMonth)}`
          : `Year Rhythm (${recap.period.year})`,
        VIDEO_SIZE / 2,
        292 + yShift
      )

      fillPanel(ctx, palette, 110, 350 + yShift, 860, 380, 28)

      const chartBaseY = 665 + yShift
      const maxBarH = 230
      MONTH_NAMES.forEach((label, mIdx) => {
        const pt = monthlyPoints[mIdx]
        const val = typeof pt?.y === "number" ? pt.y : 0
        const barH = Math.max(8, (val / maxMonth) * maxBarH * barEase)
        const bx = 152 + mIdx * 65
        const by = chartBaseY - barH

        drawRoundedRect(ctx, bx, by, 42, barH, 10)
        ctx.fillStyle = val === maxMonth ? palette.primary : palette.coral
        ctx.fill()

        ctx.fillStyle = palette.mutedInk
        ctx.font = `600 14px ${bodyFont}`
        ctx.textAlign = "center"
        ctx.fillText(label, bx + 21, chartBaseY + 24)
      })

      ctx.textAlign = "center"
      ctx.fillStyle = palette.mutedInk
      ctx.font = `600 22px ${bodyFont}`
      ctx.fillText(
        `Most active weekday: ${
          favoriteWeekday ? `${String(favoriteWeekday)}s` : "Consistent pace"
        }`,
        VIDEO_SIZE / 2,
        786 + yShift
      )
      ctx.restore()
    }

    // Scene 4: Final Branded Summary Lockup
    if (sceneIndex === 4) {
      ctx.save()
      ctx.globalAlpha = enterEase
      const yShift = (1 - enterEase) * 20

      ctx.textAlign = "center"
      ctx.fillStyle = palette.ink
      ctx.font = `800 52px ${headingFont}`
      ctx.fillText(
        `Your ${recap.period.year} Yearbits`,
        VIDEO_SIZE / 2,
        232 + yShift
      )

      ctx.fillStyle = palette.mutedInk
      ctx.font = `600 22px ${bodyFont}`
      ctx.fillText(
        `${recap.profile.displayName || recap.profile.username} (@${recap.profile.username})`,
        VIDEO_SIZE / 2,
        278 + yShift
      )

      const summaryTiles = [
        {
          label: "Contributions",
          value: formatNumber(annual),
          bg: palette.accentBg,
          fg: palette.accentFg,
        },
        {
          label: "Commits",
          value: formatNumber(commits),
          bg: palette.infoBg,
          fg: palette.infoFg,
        },
        {
          label: "Pull Requests",
          value: formatNumber(prs),
          bg: palette.warningBg,
          fg: palette.warningFg,
        },
        {
          label: "Active Days",
          value: formatNumber(activeDays),
          bg: palette.successBg,
          fg: palette.successFg,
        },
        {
          label: "Longest Streak",
          value: `${formatNumber(streak)}d`,
          bg: palette.accentBg,
          fg: palette.primary,
        },
      ]

      summaryTiles.forEach((tile, idx) => {
        const col = idx < 3 ? idx : idx - 3
        const row = idx < 3 ? 0 : 1
        const tileW = row === 0 ? 270 : 415
        const startX = row === 0 ? 115 + col * 290 : 115 + col * 435
        const startY = 340 + row * 145 + yShift

        drawRoundedRect(ctx, startX, startY, tileW, 124, 22)
        ctx.fillStyle = tile.bg
        ctx.fill()
        ctx.strokeStyle = palette.border
        ctx.lineWidth = 1.5
        ctx.stroke()

        ctx.textAlign = "left"
        ctx.fillStyle = tile.fg
        ctx.font = `800 40px ${headingFont}`
        ctx.fillText(tile.value, startX + 26, startY + 56)

        ctx.fillStyle = palette.mutedInk
        ctx.font = `600 18px ${bodyFont}`
        ctx.fillText(tile.label, startX + 26, startY + 94)
      })

      drawRoundedRect(ctx, 210, 740 + yShift, 660, 68, 34)
      ctx.fillStyle = palette.primary
      ctx.fill()
      ctx.textAlign = "center"
      ctx.fillStyle = palette.primaryForeground
      ctx.font = `700 22px ${bodyFont}`
      ctx.fillText(
        `Check your own at ${cleanHost}/${recap.platform}/${recap.profile.username}`,
        VIDEO_SIZE / 2,
        776 + yShift
      )

      ctx.restore()
    }

    // Bottom attribution pill safely centered away from wildflowers
    fillPanel(ctx, palette, 320, frameY + frameH - 64, 440, 34, 17)
    ctx.textAlign = "center"
    ctx.fillStyle = palette.mutedInk
    ctx.font = `600 14px ${bodyFont}`
    ctx.fillText(
      `Built by @haquedot · Independent of GitHub, Inc.`,
      VIDEO_SIZE / 2,
      frameY + frameH - 46
    )

    ctx.restore()
  }

  recorder.start(250)
  const totalFrames = Math.round((TOTAL_DURATION_MS / 1000) * FPS)
  const frameIntervalMs = 1000 / FPS
  const startTime = performance.now()

  for (let frame = 0; frame <= totalFrames; frame++) {
    if (signal?.aborted) {
      recorder.stop()
      return completionPromise
    }

    const elapsedMs = Math.min(
      TOTAL_DURATION_MS,
      (frame / totalFrames) * TOTAL_DURATION_MS
    )
    renderFrame(elapsedMs)

    if (frame % 10 === 0 || frame === totalFrames) {
      const pct = Math.min(95, 10 + Math.round((frame / totalFrames) * 85))
      const sceneNum =
        elapsedMs < 2500
          ? 1
          : elapsedMs < 5200
            ? 2
            : elapsedMs < 8200
              ? 3
              : elapsedMs < 11000
                ? 4
                : 5
      onProgress?.({
        percent: pct,
        label: `Recording Scene ${sceneNum} of 5...`,
      })
    }

    const nextTarget = startTime + (frame + 1) * frameIntervalMs
    const waitMs = Math.max(0, nextTarget - performance.now())
    await new Promise((r) => window.setTimeout(r, waitMs))
  }

  onProgress?.({ percent: 98, label: "Finalizing video file..." })
  recorder.stop()
  return completionPromise
}
