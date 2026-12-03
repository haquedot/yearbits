import "server-only"

import { randomUUID } from "node:crypto"
import { mkdir, mkdtemp, readdir, rm, stat } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { SHORT_VIDEO_SECONDS, type VideoComposition, type VideoJobView } from "@/features/video-export/video-export"
import { AppError } from "@/lib/errors"

const keepForMs = 15 * 60 * 1000
const shortRenderLimitMs = 10 * 60 * 1000
const fullRenderLimitMs = 30 * 60 * 1000
const maxJobs = 12
const maxActive = 4
const root = join(tmpdir(), "yearbits-video")
type RenderVideo = (input: VideoComposition, directory: string, signal: AbortSignal, progress: (fraction: number) => void) => Promise<void>

interface Job extends VideoJobView {
  owner: string
  input?: VideoComposition
  controller?: AbortController
  directory?: string
  filename: string
  private: boolean
  username: string
}

function publicStatus({ id, status, progress, expiresAt, error }: Job): VideoJobView {
  return { id, status, progress, expiresAt, error }
}

async function refreshStorage() {
  await mkdir(root, { recursive: true, mode: 0o700 })
  const entries = await readdir(root, { withFileTypes: true })
  await Promise.allSettled(entries.filter((entry) => entry.isDirectory() && /^job-[a-zA-Z0-9]{6}$/.test(entry.name)).map(async (entry) => {
    const directory = join(root, entry.name)
    if (Date.now() - (await stat(directory)).mtimeMs > 60 * 60 * 1000) {
      await rm(directory, { recursive: true, force: true, maxRetries: 2 })
    }
  }))
}

export class VideoRenderQueue {
  private readonly jobs = new Map<string, Job>()
  private readonly preparing = new Set<string>()
  private running = false
  private storage?: Promise<void>

  constructor(private readonly render: RenderVideo) {}

  assertCapacity(owner: string) {
    const active = [...this.jobs.values()].filter(({ status }) => status === "queued" || status === "rendering")
    if (this.jobs.size + this.preparing.size >= maxJobs ||
      active.length + this.preparing.size >= maxActive ||
      this.preparing.has(owner) || active.some((job) => job.owner === owner)) {
      throw new AppError({
        code: "RATE_LIMITED", message: "The video render queue is full or you already have a video rendering.", retryAfterSeconds: 15,
      })
    }
  }

  reserve(owner: string) {
    this.assertCapacity(owner)
    this.preparing.add(owner)
    return () => this.preparing.delete(owner)
  }

  submit(owner: string, input: VideoComposition): VideoJobView {
    this.assertCapacity(owner)
    const username = input.username.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 39) || "profile"
    const job: Job = {
      id: randomUUID(), owner, input, username, private: input.manifest.scope === "owner-aggregate",
      filename: `yearbits-github-${username}-${input.manifest.year}-${input.aspect}.mp4`,
      status: "queued", progress: 0, expiresAt: null,
    }
    this.jobs.set(job.id, job)
    queueMicrotask(() => void this.drain())
    return publicStatus(job)
  }

  get(id: string, owner: string, githubOwner?: string) {
    const job = this.jobs.get(id)
    if (!job || job.owner !== owner || (job.private && job.username !== githubOwner?.toLowerCase()) ||
      (job.expiresAt !== null && job.expiresAt <= Date.now())) {
      throw new AppError({ code: "NOT_FOUND", message: "Video export not found or expired." })
    }
    return job
  }

  status(id: string, owner: string, githubOwner?: string) {
    return publicStatus(this.get(id, owner, githubOwner))
  }

  cancel(id: string, owner: string, githubOwner?: string) {
    const job = this.get(id, owner, githubOwner)
    if (job.status === "queued") {
      job.input = undefined
      this.finish(job, "cancelled")
    } else if (job.status === "rendering") {
      job.controller?.abort()
    } else if (job.status === "ready") {
      this.finish(job, "cancelled")
      void this.clean(job)
    }
    return publicStatus(job)
  }

  private finish(job: Job, status: "cancelled" | "failed" | "ready") {
    job.status = status
    const expiresAt = Date.now() + keepForMs
    job.expiresAt = expiresAt
    const expiration = setTimeout(async () => {
      if (job.expiresAt !== expiresAt) return
      this.jobs.delete(job.id)
      await this.clean(job)
    }, keepForMs)
    expiration.unref()
  }

  private async clean(job: Job, retries = 2) {
    if (!job.directory) return
    try {
      await rm(job.directory, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 })
      job.directory = undefined
    } catch {
      // A download stream or a renderer may still hold a file handle.
      if (retries > 0) {
        const retry = setTimeout(() => void this.clean(job, retries - 1), 30_000)
        retry.unref()
      }
    }
  }

  private async drain() {
    if (this.running) return
    const job = [...this.jobs.values()].find((entry) => entry.status === "queued")
    const input = job?.input
    if (!job || !input) return
    this.running = true
    job.input = undefined
    job.status = "rendering"
    const controller = new AbortController()
    job.controller = controller
    const duration = input.frames / input.manifest.fps
    const timeLimit = AbortSignal.timeout(duration <= SHORT_VIDEO_SECONDS ? shortRenderLimitMs : fullRenderLimitMs)
    const signal = AbortSignal.any([timeLimit, controller.signal])

    try {
      await (this.storage ??= refreshStorage().catch((error) => {
        this.storage = undefined
        throw error
      }))
      job.directory = await mkdtemp(join(root, "job-"))
      signal.throwIfAborted()
      await this.render(input, job.directory, signal, (fraction) => {
        if (Number.isFinite(fraction)) job.progress = Math.max(job.progress, Math.min(99, Math.floor(fraction * 100)))
      })
      signal.throwIfAborted()
      job.progress = 100
      this.finish(job, "ready")
    } catch (error) {
      await this.clean(job)
      if (controller.signal.aborted) {
        this.finish(job, "cancelled")
      } else {
        console.error("[yearbits-video] Render failed", { id: job.id, kind: error instanceof Error ? error.name : "Unknown" })
        job.error = timeLimit.aborted ? "The video render timed out. Try a shorter video." : "The video render failed. Please retry."
        this.finish(job, "failed")
      }
    } finally {
      job.controller = undefined
      this.running = false
      queueMicrotask(() => void this.drain())
    }
  }
}

const runtime = globalThis as typeof globalThis & { yearbitsVideoQueue?: VideoRenderQueue }
export function getVideoQueue() {
  return (runtime.yearbitsVideoQueue ??= new VideoRenderQueue(async (...args) => {
    const { renderStoryVideo } = await import("./render-story-video")
    await renderStoryVideo(...args)
  }))
}
