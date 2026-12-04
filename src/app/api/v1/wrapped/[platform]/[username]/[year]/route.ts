import crypto from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { getAuthenticatedGitHubSession } from "@/features/github/server/github-oauth"
import { platformIdSchema } from "@/features/wrapped"
import { generateRecapWithMeta } from "@/features/wrapped/server/generate-recap"
import { parseSupportedYear } from "@/lib/dates"
import { AppError, toPublicErrorPayload } from "@/lib/errors"
import { getServerEnv } from "@/lib/server/env"
import { extractClientIdentifier } from "@/lib/server/rate-limit"

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/v1/wrapped/[platform]/[username]/[year]">
) {
  const requestId = crypto.randomUUID()

  try {
    const { platform: rawPlatform, username: rawUsername, year: rawYear } =
      await context.params

    const parsedPlatform = platformIdSchema.safeParse(
      rawPlatform.toLowerCase()
    )
    if (!parsedPlatform.success) {
      throw new AppError({
        code: "NOT_FOUND",
        message: `Platform "${rawPlatform}" is not recognized.`,
        retryable: false,
      })
    }

    const env = getServerEnv()
    const year = parseSupportedYear(rawYear, new Date(), env.WRAPPED_MIN_YEAR)
    let decodedUsername: string
    try {
      decodedUsername = decodeURIComponent(rawUsername)
    } catch {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "Username parameter contains invalid URL encoding.",
      })
    }
    const clientKey = extractClientIdentifier(request.headers)
    const oauthSession =
      parsedPlatform.data === "github"
        ? await getAuthenticatedGitHubSession().catch(() => null)
        : null
    const isPrivateOwnerRecap = Boolean(
      oauthSession &&
        oauthSession.username.toLowerCase() === decodedUsername.toLowerCase()
    )

    const result = await generateRecapWithMeta(
      {
        platform: parsedPlatform.data,
        username: decodedUsername,
        year,
      },
      {
        enforceRateLimit: true,
        clientKey,
        correlationId: requestId,
        includeOwnerAggregate: isPrivateOwnerRecap,
      }
    )

    const cacheControl = isPrivateOwnerRecap
      ? "private, no-store"
      : result.cacheStatus === "stale"
        ? "public, max-age=30, s-maxage=30"
        : "public, max-age=60, s-maxage=300, stale-while-revalidate=60"

    return NextResponse.json(result.recap, {
      status: 200,
      headers: {
        "X-Request-Id": requestId,
        "X-Cache": result.cacheStatus.toUpperCase(),
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": cacheControl,
      },
    })
  } catch (error) {
    const { status, body } = toPublicErrorPayload(error, requestId)
    const headers: Record<string, string> = {
      "X-Request-Id": requestId,
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    }

    if (body.error.retryAfterSeconds !== undefined) {
      headers["Retry-After"] = String(body.error.retryAfterSeconds)
    }

    return NextResponse.json(body, {
      status,
      headers,
    })
  }
}
