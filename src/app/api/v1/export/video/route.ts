import { randomBytes } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { getAuthenticatedGitHubSession } from "@/features/github/server/github-oauth"
import { loadVideoComposition } from "@/features/video-export/server/load-video-composition"
import { readVideoBody, readVideoOwner, requireVideoOrigin, setVideoOwner, videoError, videoHeaders } from "@/features/video-export/server/http"
import { getVideoQueue } from "@/features/video-export/server/video-queue"
import { videoExportSchema } from "@/features/video-export/video-export"
import { AppError } from "@/lib/errors"
import { enforceExportRateLimit, extractClientIdentifier } from "@/lib/server/rate-limit"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const origin = requireVideoOrigin(request)
    if (process.env.YEARBITS_VIDEO_EXPORT !== "1") {
      throw new AppError({ code: "UPSTREAM_UNAVAILABLE", message: "The video renderer is unavailable on this deployment." })
    }
    const parsed = videoExportSchema.safeParse(await readVideoBody(request))
    if (!parsed.success) throw new AppError({ code: "INVALID_INPUT", message: "Check the video export settings." })
    const options = parsed.data
    const owner = readVideoOwner(request) ?? randomBytes(32).toString("hex")
    const queue = getVideoQueue()
    const release = queue.reserve(owner)
    let composition
    try {
      await enforceExportRateLimit(extractClientIdentifier(request.headers))
      const session = options.includePrivate ? await getAuthenticatedGitHubSession() : null
      composition = await loadVideoComposition(options, session)
    } finally {
      release()
    }
    const job = queue.submit(owner, composition)
    const response = NextResponse.json(job, { status: 202, headers: videoHeaders })
    setVideoOwner(response, owner, origin)
    return response
  } catch (error) {
    return videoError(error)
  }
}
