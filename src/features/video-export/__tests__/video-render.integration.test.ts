// @vitest-environment node
import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, rm } from "node:fs/promises"
import { join } from "node:path"
import { describe, expect, it, vi } from "vitest"

import { captureWorkerCount, documentForComposition, renderStoryVideo } from "@/features/video-export/server/render-story-video"
import { compositionFrames, VIDEO_ASPECTS } from "@/features/video-export/video-export"

import { makeVideo } from "./video-fixture"

vi.mock("server-only", () => ({}))

describe("HyperFrames video composition", () => {
  it("gives long renders parallel workers within the host's CPU and memory limits", () => {
    const gibibyte = 1024 ** 3
    expect(captureWorkerCount(2040, 8, 4 * gibibyte, "")).toBe(4)
    expect(captureWorkerCount(2040, 8, 1.5 * gibibyte, "")).toBe(1)
    expect(captureWorkerCount(2040, 2, 8 * gibibyte, "20")).toBe(1)
    expect(captureWorkerCount(60, 8, 4 * gibibyte, "")).toBe(1)
    expect(captureWorkerCount(60, 8, 4 * gibibyte, "2")).toBe(2)
  })

  it("escapes profile text before embedding the manifest in markup", () => {
    const input = makeVideo()
    input.displayName = "</script><script>malicious()</script>"
    const html = documentForComposition(input, "", true)
    expect(html).not.toContain("<script>malicious()")
    expect(html).toContain("\\u003c/script>")
    expect(html).toContain('data-width="1080" data-height="1920"')
    expect(html).toContain('src="./mix.wav"')
  })

  it.skipIf(process.env.YEARBITS_RENDER_SMOKE !== "1")("renders and probes H.264 and AAC in the three layouts", async () => {
    const artifacts = join(process.cwd(), "test-results", "video-render")
    await mkdir(artifacts, { recursive: true })
    for (const aspect of VIDEO_ASPECTS) {
      const directory = await mkdtemp(join(artifacts, `${aspect}-`))
      const input = makeVideo(aspect)
      if (aspect === "portrait" && process.env.YEARBITS_RENDER_FULL === "1") {
        input.frames = compositionFrames(input.manifest, "full")
      }
      try {
        await renderStoryVideo(input, directory, AbortSignal.timeout(30 * 60 * 1000), () => {})
        const path = join(directory, "story.mp4")
        const probe = JSON.parse(execFileSync("ffprobe", [
          "-v", "error", "-show_entries", "stream=codec_name,codec_type,width,height,r_frame_rate:format=duration", "-of", "json", path,
        ], { encoding: "utf8" }))
        expect(probe.streams).toContainEqual(expect.objectContaining({
          codec_type: "video", codec_name: "h264", ...input.size, r_frame_rate: "30/1",
        }))
        expect(probe.streams).toContainEqual(expect.objectContaining({ codec_type: "audio", codec_name: "aac" }))
        expect(Number(probe.format.duration)).toBeCloseTo(input.frames / input.manifest.fps, 1)
        for (const [name, time] of [["opening", 0], ["midpoint", input.frames / input.manifest.fps * 0.53], ["closing", input.frames / input.manifest.fps * 0.96]] as const) {
          execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(time), "-i", path, "-frames:v", "1", join(directory, `${name}.png`)])
        }
      } catch (error) {
        await rm(directory, { recursive: true, force: true })
        throw error
      }
    }
  }, 32 * 60 * 1000)
})
