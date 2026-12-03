import { open } from "node:fs/promises"
import { join } from "node:path"
import { Readable } from "node:stream"

import { NextResponse, type NextRequest } from "next/server"

import { getAuthenticatedGitHubSession } from "@/features/github/server/github-oauth"
import { readVideoOwner, requireVideoOrigin, videoError, videoHeaders } from "@/features/video-export/server/http"
import { getVideoQueue } from "@/features/video-export/server/video-queue"
import { AppError } from "@/lib/errors"

export const runtime = "nodejs"
type Context = RouteContext<"/api/v1/export/video/[jobId]">

async function access(request: NextRequest, context: Context) {
  const owner = readVideoOwner(request)
  if (!owner) throw new AppError({ code: "NOT_FOUND", message: "Video export not found or expired." })
  const { jobId } = await context.params
  const session = await getAuthenticatedGitHubSession().catch(() => null)
  return { jobId, owner, githubOwner: session?.username }
}

export async function GET(request: NextRequest, context: Context) {
  try {
    const { jobId, owner, githubOwner } = await access(request, context)
    const queue = getVideoQueue()
    if (request.nextUrl.searchParams.get("download") !== "1") {
      return NextResponse.json(queue.status(jobId, owner, githubOwner), { headers: videoHeaders })
    }

    const job = queue.get(jobId, owner, githubOwner)
    if (job.status !== "ready" || !job.directory) {
      throw new AppError({ code: "NOT_FOUND", message: "The requested MP4 is not available." })
    }
    const file = await open(join(job.directory, "story.mp4"), "r").catch(() => {
      throw new AppError({ code: "NOT_FOUND", message: "The requested MP4 is not available." })
    })
    try {
      const { size } = await file.stat()
      return new NextResponse(
        Readable.toWeb(file.createReadStream()) as unknown as ReadableStream<Uint8Array>,
        {
          headers: {
            ...videoHeaders,
            "Content-Length": String(size),
            "Content-Type": "video/mp4",
            "Content-Disposition": `attachment; filename="${job.filename}"`,
          },
        }
      )
    } catch (error) {
      await file.close()
      throw error
    }
  } catch (error) {
    return videoError(error)
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    requireVideoOrigin(request)
    const { jobId, owner, githubOwner } = await access(request, context)
    return NextResponse.json(getVideoQueue().cancel(jobId, owner, githubOwner), { headers: videoHeaders })
  } catch (error) {
    return videoError(error)
  }
}
