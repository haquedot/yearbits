// @vitest-environment node
import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, rm } from "node:fs/promises"
import { join } from "node:path"
import { describe, expect, it, vi } from "vitest"

import { captureWorkerCount, documentForComposition, renderStoryVideo } from "@/features/video-export/server/render-story-video"
import { sceneShots } from "@/features/video-export/server/render-scene-video"
import { compositionFrames, sourceFrame, VIDEO_ASPECTS, VIDEO_MOTION } from "@/features/video-export/video-export"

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

  it("uses one shot per scene and preserves the exact output frame budget for both durations", () => {
    for (const duration of ["full", "short"] as const) {
      const input = makeVideo()
      input.frames = compositionFrames(input.manifest, duration)
      const shots = sceneShots(input)
      expect(shots).toHaveLength(input.manifest.scenes.length)
      expect(shots.reduce((frames, shot) => frames + shot.frames, 0)).toBe(input.frames)
      let start = 0
      for (const [index, shot] of shots.entries()) {
        const scene = input.manifest.scenes[index]
        expect(sourceFrame(input, start / input.manifest.fps)).toBeGreaterThanOrEqual(scene.startFrame)
        expect(sourceFrame(input, (start + shot.frames - 1) / input.manifest.fps)).toBeLessThan(scene.startFrame + scene.durationFrames)
        expect(shot.seekFrame).toBeGreaterThanOrEqual(start)
        expect(shot.seekFrame).toBeLessThan(start + shot.frames)
        start += shot.frames
      }
    }
  })

  it.skipIf(process.env.YEARBITS_RENDER_SMOKE !== "1").each(VIDEO_MOTION)("renders and probes %s MP4s in the three layouts", async (motion) => {
    const artifacts = join(process.cwd(), "test-results", "video-render")
    await mkdir(artifacts, { recursive: true })
    for (const aspect of VIDEO_ASPECTS) {
      const directory = await mkdtemp(join(artifacts, `${motion}-${aspect}-`))
      const input = makeVideo(aspect)
      input.motion = motion
      if (aspect === "portrait" && process.env.YEARBITS_RENDER_FULL === "1") {
        input.frames = compositionFrames(input.manifest, "full")
      }
      try {
        const started = performance.now()
        await renderStoryVideo(input, directory, AbortSignal.timeout(30 * 60 * 1000), () => {})
        console.info(`${motion} ${aspect} render took ${((performance.now() - started) / 1000).toFixed(1)}s`)
        const path = join(directory, "story.mp4")
        const probe = JSON.parse(execFileSync("ffprobe", [
          "-v", "error", "-show_entries", "stream=codec_name,codec_type,width,height,r_frame_rate,nb_frames,duration:format=duration", "-of", "json", path,
        ], { encoding: "utf8" }))
        expect(probe.streams).toContainEqual(expect.objectContaining({
          codec_type: "video", codec_name: "h264", ...input.size,
          ...(motion === "animated"
            ? { r_frame_rate: "30/1", nb_frames: String(input.frames) }
            : { nb_frames: String(sceneShots(input).length) }),
        }))
        expect(probe.streams).toContainEqual(expect.objectContaining({ codec_type: "audio", codec_name: "aac" }))
        expect(Number(probe.format.duration)).toBeCloseTo(input.frames / input.manifest.fps, 1)
        const video = probe.streams.find((stream: { codec_type: string }) => stream.codec_type === "video")
        expect(Number(video.duration)).toBeCloseTo(input.frames / input.manifest.fps, 1)
        for (const [name, time] of [["opening", 0], ["midpoint", input.frames / input.manifest.fps * 0.53], ["closing", input.frames / input.manifest.fps * 0.96]] as const) {
          // Seek to the sample start for the held images so FFmpeg can extract it.
          const shots = sceneShots(input)
          let startFrame = 0
          for (const shot of shots) {
            if (startFrame + shot.frames > time * input.manifest.fps) break
            startFrame += shot.frames
          }
          const seek = motion === "scenes" ? startFrame / input.manifest.fps : time
          execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(seek), "-i", path, "-frames:v", "1", join(directory, `${name}.png`)])
        }
      } catch (error) {
        await rm(directory, { recursive: true, force: true })
        throw error
      }
    }
  }, 32 * 60 * 1000)
})
