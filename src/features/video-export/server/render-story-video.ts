import "server-only"

import { execFile } from "node:child_process"
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { promisify } from "node:util"

import { createRenderJob, executeRenderJob } from "@hyperframes/producer"
import { build } from "esbuild"

import { AUDIO_ASSETS, buildStoryAudioTimeline } from "@/features/audio/story-audio-timeline"
import type { VideoComposition } from "@/features/video-export/video-export"

const run = promisify(execFile)
const sourceDirectory = "src/features/video-export/composition"
const staticAssets = [
  ["public/assets/home/yearbits-modal-background-export.png", "assets/home/yearbits-modal-background-export.png"],
  ["public/assets/logos/logo_icon.png", "assets/logos/logo_icon.png"],
  ["public/assets/story/cat-part-1.webp", "assets/story/cat-part-1.webp"],
  ["public/assets/story/cat-sleep.webp", "assets/story/cat-sleep.webp"],
  ["public/assets/story/cat-walk.webp", "assets/story/cat-walk.webp"],
  ["public/assets/story/cloud.webp", "assets/story/cloud.webp"],
  ["public/assets/story/corner-branch.webp", "assets/story/corner-branch.webp"],
  ["public/assets/story/developer-leg-left.webp", "assets/story/developer-leg-left.webp"],
  ["public/assets/story/developer-leg-right.webp", "assets/story/developer-leg-right.webp"],
  ["public/assets/story/developer-seated.webp", "assets/story/developer-seated.webp"],
  ["public/assets/story/developer-walk-body.webp", "assets/story/developer-walk-body.webp"],
  ["public/assets/story/distant-landscape.webp", "assets/story/distant-landscape.webp"],
  ["public/assets/story/garden.webp", "assets/story/garden.webp"],
  ["public/assets/story/grass-field.webp", "assets/story/grass-field.webp"],
  ["public/assets/story/sakura.webp", "assets/story/sakura.webp"],
  ["public/assets/story/water-field.webp", "assets/story/water-field.webp"],
  ["src/features/sharing/server/fonts/outfit-700.ttf", "outfit-700.ttf"],
  ["src/features/sharing/server/fonts/outfit-800.ttf", "outfit-800.ttf"],
  ["src/features/sharing/server/fonts/plus-jakarta-sans-400.ttf", "plus-jakarta-sans-400.ttf"],
  ["src/features/sharing/server/fonts/plus-jakarta-sans-600.ttf", "plus-jakarta-sans-600.ttf"],
  ["src/features/sharing/server/fonts/plus-jakarta-sans-700.ttf", "plus-jakarta-sans-700.ttf"],
  ["src/features/sharing/server/fonts/fraunces-latin.woff2", "fraunces-latin.woff2"],
  ["src/features/sharing/server/fonts/fraunces-italic-latin.woff2", "fraunces-italic-latin.woff2"],
  ["src/features/sharing/server/fonts/pixelify-sans-latin.woff2", "pixelify-sans-latin.woff2"],
  ["src/features/sharing/server/fonts/geist-mono-latin.woff2", "geist-mono-latin.woff2"],
] as const

async function mixAudio(composition: VideoComposition, output: string, signal: AbortSignal): Promise<boolean> {
  const timeline = buildStoryAudioTimeline(composition.manifest)
  const clips = timeline.clips.filter(({ track }) => composition.audio[track])
  if (!clips.length) return false

  const inputs = clips.flatMap(({ loop, asset }) => [
    ...(loop ? ["-stream_loop", "-1"] : []),
    "-i", join(process.cwd(), "public", "audio", `${AUDIO_ASSETS[asset]}.mp3`),
  ])
  const channels = clips.map((clip, index) => {
    const length = clip.end - clip.start
    const fadeOut = Math.min(length, clip.fadeOut)
    return `[${index}:a]atrim=duration=${length},asetpts=PTS-STARTPTS,volume=${clip.gain},afade=t=in:d=${clip.fadeIn},afade=t=out:st=${length - fadeOut}:d=${fadeOut},adelay=${Math.round(clip.start * 1000)}:all=1[a${index}]`
  })
  const duration = composition.frames / composition.manifest.fps
  const speed = timeline.duration / duration
  const tempo = speed > 1 ? `,atempo=${Math.sqrt(speed)},atempo=${Math.sqrt(speed)}` : ""
  const buses = clips.map((_, index) => `[a${index}]`).join("")
  channels.push(`${buses}amix=inputs=${clips.length}:normalize=0,volume=0.65,alimiter=limit=0.9:level=false,apad,atrim=duration=${timeline.duration}${tempo},apad,atrim=duration=${duration}[mix]`)
  await run("ffmpeg", [
    "-nostdin", "-v", "error", "-y", ...inputs, "-filter_complex", channels.join(";"),
    "-map", "[mix]", "-c:a", "pcm_s16le", "-ar", "48000", output,
  ], { signal, windowsHide: true })
  return true
}

export function documentForComposition(composition: VideoComposition, style: string, hasAudio: boolean) {
  const { width, height } = composition.size
  const duration = composition.frames / composition.manifest.fps
  // A JSON script element is still parsed as HTML. Escape its tag delimiters.
  const input = JSON.stringify(composition).replaceAll("<", "\\u003c")
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Yearbits</title>
<style>${style}</style></head><body>
<div id="yearbits" data-composition-id="yearbits" data-start="0" data-duration="${duration}" data-width="${width}" data-height="${height}">
<div id="yearbits-frame"></div>
${hasAudio ? `<audio id="yearbits-audio" src="./mix.wav" data-start="0" data-duration="${duration}" data-track-index="1" data-volume="1"></audio>` : ""}
</div><script id="yearbits-input" type="application/json">${input}</script><script src="./composition.js"></script></body></html>`
}

export async function renderStoryVideo(
  composition: VideoComposition,
  directory: string,
  signal: AbortSignal,
  progress: (value: number) => void
) {
  const project = join(directory, "composition")
  await mkdir(project)
  try {
    const styleFiles = ["src/styles/tokens.css", `${sourceDirectory}/composition.css`]
    const styles = await Promise.all(styleFiles.map((file) => readFile(file, "utf8")))
    const prepared = await Promise.allSettled([
      build({
        absWorkingDir: process.cwd(),
        entryPoints: [`${sourceDirectory}/entry.tsx`],
        outfile: join(project, "composition.js"),
        bundle: true,
        minify: true,
        platform: "browser",
        format: "iife",
        jsx: "automatic",
        define: { "process.env.NODE_ENV": '"production"' },
        logLevel: "silent",
      }),
      ...staticAssets.map(async ([source, relative]) => {
        const destination = join(project, relative)
        await mkdir(dirname(destination), { recursive: true })
        await copyFile(source, destination)
      }),
    ])
    const failure = prepared.find((item) => item.status === "rejected")
    if (failure?.status === "rejected") throw failure.reason
    signal.throwIfAborted()
    const hasAudio = await mixAudio(composition, join(project, "mix.wav"), signal)
    signal.throwIfAborted()
    await writeFile(join(project, "index.html"), documentForComposition(composition, styles.join("\n"), hasAudio))
    const job = createRenderJob({ fps: 30, quality: "standard", format: "mp4", workers: 1 })
    await executeRenderJob(job, project, join(directory, "story.mp4"), (job) => progress(job.progress), signal)
  } finally {
    await rm(project, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
  }
}
