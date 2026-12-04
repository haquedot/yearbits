// @vitest-environment node
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { VideoCompositionFrame } from "@/components/ui/video-composition-frame"
import { VideoRenderQueue } from "@/features/video-export/server/video-queue"
import { compositionFrames, sourceFrame, videoDimensions, videoExportSchema } from "@/features/video-export/video-export"

import { makeVideo } from "./video-fixture"

vi.mock("server-only", () => ({}))

describe("video composition and render queue", () => {
  it("uses the requested dimensions and spans the full story even in a short video", () => {
    const input = makeVideo()
    expect(input.size).toEqual({ width: 1080, height: 1920 })
    expect(videoDimensions("landscape", "1080p")).toEqual({ width: 1920, height: 1080 })
    expect(videoDimensions("square", "720p")).toEqual({ width: 720, height: 720 })
    expect(input.manifest.totalFrames).toBe(2190)
    expect(compositionFrames(input.manifest, "short")).toBe(900)
    expect(sourceFrame(input, 0)).toBe(0)
    expect(sourceFrame(input, 100)).toBe(2189)
  })

  it("accepts only bounded render settings and rejects client-provided manifests", () => {
    const settings = {
      username: "octocat", year: 2025, aspect: "portrait", resolution: "1080p",
      duration: "full", timezone: "America/Los_Angeles", includePrivate: false, audio: makeVideo().audio,
    }
    expect(videoExportSchema.safeParse(settings).success).toBe(true)
    expect(videoExportSchema.safeParse({ ...settings, timezone: "../../secret" }).success).toBe(false)
    expect(videoExportSchema.safeParse({ ...settings, manifest: makeVideo().manifest }).success).toBe(false)
  })

  it("binds status and cancellation to the visitor and the connected GitHub owner", () => {
    const renderer = vi.fn()
    const queue = new VideoRenderQueue(renderer)
    const input = makeVideo()
    input.manifest.scope = "owner-aggregate"
    const job = queue.submit("visitor-one", input)
    expect(() => queue.status(job.id, "visitor-two", "fixture")).toThrow(/not found/i)
    expect(() => queue.status(job.id, "visitor-one", "other-profile")).toThrow(/not found/i)
    expect(() => queue.status(job.id, "visitor-one")).toThrow(/not found/i)
    expect(() => queue.cancel(job.id, "visitor-two", "fixture")).toThrow(/not found/i)
    expect(queue.cancel(job.id, "visitor-one", "fixture").status).toBe("cancelled")
    expect(renderer).not.toHaveBeenCalled()
  })

  it("reserves capacity before retrieving upstream data and permits another job after release", () => {
    const queue = new VideoRenderQueue(vi.fn())
    const release = queue.reserve("visitor")
    expect(() => queue.reserve("visitor")).toThrow(/already have a video/i)
    release()
    const job = queue.submit("visitor", makeVideo())
    expect(queue.cancel(job.id, "visitor").status).toBe("cancelled")
  })

  it("keeps renderer percentages on the 0–100 scale and waits for completion before reporting 100", async () => {
    const finish = Promise.withResolvers<void>()
    const renderer = vi.fn<ConstructorParameters<typeof VideoRenderQueue>[0]>(
      async (_input, _directory, _signal, report) => {
        report(12)
        await finish.promise
      }
    )
    const queue = new VideoRenderQueue(renderer)
    const job = queue.submit("visitor", makeVideo())

    try {
      await vi.waitFor(() => {
        expect(queue.status(job.id, "visitor")).toMatchObject({ status: "rendering", progress: 12 })
      })
      const report = renderer.mock.calls[0][3]
      report(67)
      report(40)
      report(Number.NaN)
      expect(queue.status(job.id, "visitor").progress).toBe(67)
      report(100)
      expect(queue.status(job.id, "visitor")).toMatchObject({ status: "rendering", progress: 99 })
    } finally {
      finish.resolve()
      await vi.waitFor(() => {
        expect(queue.status(job.id, "visitor")).toMatchObject({ status: "ready", progress: 100 })
      })
      queue.cancel(job.id, "visitor")
    }
  })

  it("renders identical static frame markup on repeated seeks and advances scenes over time", () => {
    const input = makeVideo("portrait")
    const renderAt = (seconds: number) =>
      renderToStaticMarkup(createElement(VideoCompositionFrame, { composition: input, seconds }))

    const openingA = renderAt(0)
    const openingB = renderAt(0)
    const midpoint = renderAt(0.8)
    const closing = renderAt(1.5)

    expect(openingA).toBe(openingB)
    expect(openingA).not.toBe(midpoint)
    expect(openingA).toContain('data-video-scene="arrival"')
    expect(openingA).toContain("Video fixture")
    expect(midpoint).toContain('data-video-scene="projects"')
    expect(closing).toContain('data-video-scene="departure"')
    expect(closing).toContain("video-summary-deck")
  })
})
