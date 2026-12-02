import { notFound, redirect } from "next/navigation"

import {
  getPlatformMetadata,
  isPlatformEnabled,
  parseProfileUsernameInput,
} from "@/features/wrapped"
import { getCurrentUtcYear } from "@/lib/dates"

type PlatformUsernamePageProps = {
  params: Promise<{
    platform: string
    username: string
  }>
}

function safeDecodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

export default async function PlatformUsernameRedirectPage({
  params,
}: PlatformUsernamePageProps) {
  const { platform: rawPlatform, username: rawUsername } = await params
  const meta = getPlatformMetadata(rawPlatform.toLowerCase())

  if (!meta) {
    notFound()
  }

  if (!isPlatformEnabled(meta.id)) {
    redirect(`/${meta.id}`)
  }

  const decoded = safeDecodeSegment(rawUsername)
  if (!decoded) {
    redirect(`/${meta.id}`)
  }

  const parsed = parseProfileUsernameInput(decoded)
  if (!parsed.ok) {
    redirect(`/${meta.id}`)
  }

  const currentYear = getCurrentUtcYear()
  redirect(
    `/${meta.id}/${encodeURIComponent(parsed.normalizedUsername)}/${currentYear}`
  )
}

