import { ImageResponse } from "next/og"
import { NextResponse, type NextRequest } from "next/server"
import crypto from "node:crypto"

import { CACHE_TTLS } from "@/config/limits"
import {
  buildCanonicalShareUrl,
  buildSafeExportFilename,
} from "@/features/sharing/lib/canonical-url"
import {
  buildSquareExportElement,
  getExportResponseFonts,
  loadTrustedAvatarDataUri,
  RENDER_EXPORT_SIZE,
} from "@/features/sharing/server/render-image-card"
import {
  getPlatformMetadata,
  isPlatformEnabled,
  parseProfileUsernameInput,
} from "@/features/wrapped"
import { generateRecapWithMeta } from "@/features/wrapped/server/generate-recap"
import { parseSupportedYear } from "@/lib/dates"
import { AppError, isAppError, toPublicErrorPayload } from "@/lib/errors"
import { getServerEnv } from "@/lib/server/env"
import { isValidIanaTimezone } from "@/lib/timezone"
import { createStructuredLogger } from "@/lib/server/logger"
import {
  enforceExportRateLimit,
  extractClientIdentifier,
} from "@/lib/server/rate-limit"

const logger = createStructuredLogger()

function errorJsonResponse(
  error: unknown,
  correlationId: string
): NextResponse {
  const { status, body } = toPublicErrorPayload(error, correlationId)
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Request-Id": correlationId,
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
  })

  if (body.error.retryAfterSeconds !== undefined) {
    headers.set("Retry-After", String(body.error.retryAfterSeconds))
  }

  return NextResponse.json(body, { status, headers })
}

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/export/[platform]/[username]/[year]">
): Promise<NextResponse> {
  const startedAt = Date.now()
  const correlationId = crypto.randomUUID()
  const { platform: rawPlatform, username: rawUsername, year: rawYear } =
    await ctx.params

  const searchParams = request.nextUrl.searchParams
  const rawFormat = (searchParams.get("format") ?? "png").toLowerCase()
  const rawSize = (searchParams.get("size") ?? "square").toLowerCase()
  const timezone = searchParams.get("timezone")

  try {
    if (rawFormat !== "png") {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "Only format=png is supported for recap card exports.",
      })
    }

    if (rawSize !== "square") {
      throw new AppError({
        code: "INVALID_INPUT",
        message:
          "Only size=square (1080x1080) is enabled in this release.",
      })
    }
    if (timezone !== null && (timezone.length > 100 || !isValidIanaTimezone(timezone))) {
      throw new AppError({ code: "INVALID_INPUT", message: "Choose a valid time zone." })
    }

    const platform = rawPlatform.toLowerCase()
    const metadata = getPlatformMetadata(platform)
    if (!metadata || !isPlatformEnabled(metadata.id)) {
      throw new AppError({
        code: "PLATFORM_DISABLED",
        message: `Platform '${rawPlatform}' is not enabled for recap exports.`,
      })
    }

    let decodedUsername: string
    try {
      decodedUsername = decodeURIComponent(rawUsername)
    } catch {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "Invalid URL encoding in username parameter.",
      })
    }

    const parsedUsername = parseProfileUsernameInput(decodedUsername)
    if (!parsedUsername.ok) {
      throw new AppError({
        code: "INVALID_INPUT",
        message: parsedUsername.message,
      })
    }

    const year = parseSupportedYear(rawYear, new Date(), metadata.minYear)
    const clientKey = extractClientIdentifier(request.headers)

    await enforceExportRateLimit(clientKey)

    const result = await generateRecapWithMeta(
      {
        platform: metadata.id,
        username: parsedUsername.normalizedUsername,
        year,
      },
      {
        correlationId,
        enforceRateLimit: true,
        clientKey,
      }
    )

    const canonicalUrl = buildCanonicalShareUrl(
      metadata.id,
      result.recap.profile.username.toLowerCase(),
      year,
      getServerEnv().APP_URL
    )

    const avatarDataUri = await loadTrustedAvatarDataUri(
      result.recap.profile.avatarUrl
    )

    const element = buildSquareExportElement({
      recap: result.recap,
      size: "square",
      canonicalUrl,
      avatarDataUri,
      timezone: timezone ?? undefined,
    })

    const rendered = new ImageResponse(element, {
      width: RENDER_EXPORT_SIZE.width,
      height: RENDER_EXPORT_SIZE.height,
      fonts: getExportResponseFonts(),
    })

    const pngBuffer = await rendered.arrayBuffer()
    const filename = buildSafeExportFilename(
      metadata.id,
      result.recap.profile.username,
      year
    )

    const cacheTtl = result.recap.period.isYearToDate
      ? CACHE_TTLS.currentYearSeconds
      : CACHE_TTLS.historicalYearSeconds

    logger.log("info", {
      correlationId,
      event: "wrapped.export.completed",
      platform: metadata.id,
      year,
      durationMs: Date.now() - startedAt,
      cacheStatus: result.cacheStatus,
      httpStatus: 200,
    })

    return new NextResponse(pngBuffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control":
          result.cacheStatus === "stale"
            ? "private, no-store"
            : `public, max-age=0, s-maxage=${cacheTtl}`,
        "X-Request-Id": correlationId,
        "X-Cache": result.cacheStatus,
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    logger.log("warn", {
      correlationId,
      event: "wrapped.export.failed",
      platform: rawPlatform,
      durationMs: Date.now() - startedAt,
      httpStatus: isAppError(error) ? error.status : 500,
      errorCode: isAppError(error) ? error.code : "INTERNAL_ERROR",
    })
    return errorJsonResponse(error, correlationId)
  }
}

