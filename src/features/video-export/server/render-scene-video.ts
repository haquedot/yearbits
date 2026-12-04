import "server-only"

import { execFile } from "node:child_process"
import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { promisify } from "node:util"

import {
  captureFrameToBuffer,
  closeCaptureSession,
  createCaptureSession,
  createFileServer,
  initializeSession,
  type ProducerConfig,
} from "@hyperframes/producer"

import { sourceFrame, type VideoComposition } from "@/features/video-export/video-export"

const run = promisify(execFile)

export function sceneShots(composition: VideoComposition) {
  const { fps, scenes } = composition.manifest
  let start = 0
  return scenes.flatMap((scene) => {
    const nextScene = scene.startFrame + scene.durationFrames
    let end = start
    while (end < composition.frames && sourceFrame(composition, end / fps) < nextScene) end++
    if (end === start) return []

    // Capture after the scene's construction and reveal animations have resolved.
    const seekFrame = start + Math.round((end - start - 1) * 0.85)
    const shot = { seekFrame, frames: end - start }
    start = end
    return [shot]
  })
}

export async function renderSceneVideo(
  composition: VideoComposition,
  project: string,
  output: string,
  audio: string | undefined,
  config: ProducerConfig,
  signal: AbortSignal,
  progress: (percent: number) => void
) {
  const { fps } = composition.manifest
  const captureRate = { num: fps, den: 1 }
  const shots = sceneShots(composition)
  const input = ["ffconcat version 1.0"]
  const server = await createFileServer({ projectDir: project, fps: captureRate })
  try {
    const session = await createCaptureSession(server.url, project, {
      ...composition.size, fps: captureRate, format: "jpeg", quality: 90,
      requiresWebGpu: false,
    }, null, { ...config, signal, forceScreenshot: true, useDrawElement: false })
    try {
      await initializeSession(session)
      for (const [index, shot] of shots.entries()) {
        signal.throwIfAborted()
        const filename = `shot-${index}.jpg`
        const { buffer } = await captureFrameToBuffer(session, shot.seekFrame, shot.seekFrame / fps)
        await writeFile(join(project, filename), buffer, { signal })
        input.push(`file '${filename}'`, `option framerate ${fps}`, `duration ${(shot.frames / fps).toFixed(9)}`)
        progress(10 + 65 * (index + 1) / shots.length)
      }
    } finally {
      await closeCaptureSession(session)
    }
  } finally {
    server.close()
  }

  signal.throwIfAborted()
  const list = join(project, "shots.ffconcat")
  await writeFile(list, input.join("\n") + "\n", { signal })
  const last = shots.length - 1
  // Earlier samples are held until the next timestamp. Set the final sample's
  // duration explicitly, so the muxer can hold it without encoding duplicate frames.
  const finalHold = `setts=duration=if(eq(N\\,${last})\\,${shots[last].frames}\\,DURATION)`
  await run("ffmpeg", [
    "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list,
    ...(audio ? ["-i", audio, "-map", "1:a:0", "-c:a", "aac", "-b:a", "160k"] : []),
    "-map", "0:v:0", "-vf", "format=yuv420p", "-fps_mode", "vfr", "-enc_time_base", `1:${fps}`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-g", "1", "-bsf:v", finalHold,
    "-video_track_timescale", String(fps), "-movflags", "+faststart", output,
  ], { signal, windowsHide: true })
}
