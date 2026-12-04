import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import crypto from "node:crypto"

import { AdvancedResults } from "@/features/github/components/AdvancedResults"
import { getAuthenticatedGitHubSession } from "@/features/github/server/github-oauth"
import {
  buildCanonicalShareUrl,
  buildCanonicalSummaryPath,
  SummaryExperience,
} from "@/features/sharing"
import { StoryErrorRetryView } from "@/features/story-player"
import {
  getPlatformMetadata,
  isPlatformEnabled,
  parseProfileUsernameInput,
} from "@/features/wrapped"
import { generateRecapWithMeta } from "@/features/wrapped/server/generate-recap"
import { parseSupportedYear } from "@/lib/dates"
import { isAppError, toPublicErrorPayload } from "@/lib/errors"
import { getServerEnv } from "@/lib/server/env"
import { extractClientIdentifier } from "@/lib/server/rate-limit"

export const dynamic = "force-dynamic"

type SummaryPageProps = {
  params: Promise<{
    platform: string
    username: string
    year: string
  }>
}

function safeDecodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: SummaryPageProps): Promise<Metadata> {
  const { platform, username, year } = await params
  const decodedUsername = safeDecodeSegment(username) ?? username
  const meta = getPlatformMetadata(platform.toLowerCase())
  const label = meta?.name ?? platform

  return {
    title: `${decodedUsername} · ${year} ${label} Summary`,
    description: `Static annual ${label} activity summary and shareable recap for ${decodedUsername} in ${year} (UTC).`,
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    },
  }
}

export default async function WrappedSummaryPage({ params }: SummaryPageProps) {
  const { platform: rawPlatform, username: rawUsername, year: rawYear } =
    await params

  const normalizedPlatform = rawPlatform.toLowerCase()
  const meta = getPlatformMetadata(normalizedPlatform)

  if (!meta) {
    notFound()
  }

  if (!isPlatformEnabled(meta.id)) {
    return (
      <StoryErrorRetryView
        code="PLATFORM_DISABLED"
        message={`${meta.name} is not enabled yet.`}
        platform={meta.id}
        username={rawUsername}
        year={rawYear}
        retryable={false}
      />
    )
  }

  const decodedUsername = safeDecodeSegment(rawUsername)
  if (!decodedUsername) {
    return (
      <StoryErrorRetryView
        code="INVALID_INPUT"
        message="Invalid URL encoding in username parameter."
        platform={meta.id}
        year={rawYear}
        retryable={false}
      />
    )
  }

  const parsedUser = parseProfileUsernameInput(decodedUsername)
  if (!parsedUser.ok) {
    return (
      <StoryErrorRetryView
        code="INVALID_INPUT"
        message={parsedUser.message}
        platform={meta.id}
        username={decodedUsername}
        year={rawYear}
        retryable={false}
      />
    )
  }

  let parsedYear: number
  try {
    parsedYear = parseSupportedYear(rawYear, new Date(), meta.minYear)
  } catch (error) {
    const requestId = crypto.randomUUID()
    const payload = toPublicErrorPayload(error, requestId).body.error
    return (
      <StoryErrorRetryView
        code={payload.code}
        message={payload.message}
        platform={meta.id}
        username={parsedUser.normalizedUsername}
        year={rawYear}
        retryable={payload.retryable}
        requestId={payload.requestId}
      />
    )
  }

  const canonicalYearStr = String(parsedYear)
  if (
    rawPlatform !== meta.id ||
    decodedUsername !== parsedUser.normalizedUsername ||
    rawYear !== canonicalYearStr
  ) {
    redirect(
      buildCanonicalSummaryPath(
        meta.id,
        parsedUser.normalizedUsername,
        parsedYear
      )
    )
  }

  const requestHeaders = await headers()
  const clientKey = extractClientIdentifier(requestHeaders)
  const correlationId = crypto.randomUUID()
  const oauthSession =
    meta.id === "github"
      ? await getAuthenticatedGitHubSession().catch(() => null)
      : null
  const isPrivateOwnerRecap = Boolean(
    oauthSession &&
      oauthSession.username.toLowerCase() ===
        parsedUser.normalizedUsername.toLowerCase()
  )

  let recapResult: Awaited<ReturnType<typeof generateRecapWithMeta>> | null =
    null
  let errorPayload: {
    code: ReturnType<typeof toPublicErrorPayload>["body"]["error"]["code"]
    message: string
    retryable: boolean
    retryAfterSeconds?: number
    requestId: string
  } | null = null

  try {
    recapResult = await generateRecapWithMeta(
      {
        platform: meta.id,
        username: parsedUser.normalizedUsername,
        year: parsedYear,
      },
      {
        correlationId,
        enforceRateLimit: true,
        clientKey,
        includeOwnerAggregate: isPrivateOwnerRecap,
      }
    )
  } catch (error) {
    const publicError = toPublicErrorPayload(error, correlationId).body.error
    errorPayload = {
      code: isAppError(error) ? error.code : publicError.code,
      message: publicError.message,
      retryable: publicError.retryable,
      retryAfterSeconds: publicError.retryAfterSeconds,
      requestId: publicError.requestId,
    }
  }

  if (errorPayload || !recapResult) {
    const err = errorPayload ?? {
      code: "INTERNAL_ERROR" as const,
      message: "Unable to load summary right now.",
      retryable: true,
      requestId: correlationId,
    }
    return (
      <StoryErrorRetryView
        code={err.code}
        message={err.message}
        platform={meta.id}
        username={parsedUser.normalizedUsername}
        year={parsedYear}
        retryable={err.retryable}
        retryAfterSeconds={err.retryAfterSeconds}
        requestId={err.requestId}
      />
    )
  }

  const appUrl = getServerEnv().APP_URL
  const canonicalShareUrl = buildCanonicalShareUrl(
    meta.id,
    recapResult.recap.profile.username.toLowerCase(),
    parsedYear,
    appUrl
  )

  return (
    <SummaryExperience
      recap={recapResult.recap}
      canonicalShareUrl={canonicalShareUrl}
      appBaseUrl={appUrl}
    >
      {recapResult.recap.platform === "github" && recapResult.recap.insights && (
        <AdvancedResults
          insights={recapResult.recap.insights}
          calendarCoverage={recapResult.recap.coverage}
        />
      )}
    </SummaryExperience>
  )
}

