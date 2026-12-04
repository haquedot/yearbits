import "server-only"

import { execFile } from "node:child_process"
import { access, copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { availableParallelism, freemem, homedir } from "node:os"
import { dirname, join } from "node:path"
import { promisify } from "node:util"

import { createRenderJob, executeRenderJob, resolveConfig } from "@hyperframes/producer"
import { build } from "esbuild"

import { AUDIO_ASSETS, buildStoryAudioTimeline } from "@/features/audio/story-audio-timeline"
import type { VideoComposition } from "@/features/video-export/video-export"

import { renderSceneVideo } from "./render-scene-video"

const run = promisify(execFile)
const sourceDirectory = "src/features/video-export/composition"
const gibibyte = 1024 ** 3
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

export function captureWorkerCount(
  frames: number,
  cores = availableParallelism(),
  freeBytes = freemem(),
  workerSetting = process.env.YEARBITS_VIDEO_WORKERS
) {
  const configured = Number(workerSetting)
  if (Number.isInteger(configured) && configured >= 1 && configured <= 4) {
    return configured
  }
  if (frames <= 120) return 1
  // Keep CPU and memory available for Next.js, audio mixing, and H.264 encoding.
  const cpuBudget = Math.floor(cores / 2)
  const memoryBudget = Math.floor((freeBytes - gibibyte) / (0.75 * gibibyte))
  return Math.max(1, Math.min(4, cpuBudget, memoryBudget))
}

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

async function ensureHeadlessShellPath(): Promise<void> {
  if (process.env.PRODUCER_HEADLESS_SHELL_PATH?.trim()) return
  const baseDirs =
    process.platform === "win32"
      ? [join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "ms-playwright")]
      : [join(homedir(), ".cache", "ms-playwright")]
  const exe = process.platform === "win32" ? "chrome-headless-shell.exe" : "chrome-headless-shell"
  for (const base of baseDirs) {
    const entries = await readdir(base, { withFileTypes: true }).catch(() => [])
    const shells = entries
      .filter((entry) => entry.isDirectory() && entry.name.startsWith("chromium_headless_shell-"))
      .sort((a, b) => b.name.localeCompare(a.name))
    for (const dir of shells) {
      const subDirs = await readdir(join(base, dir.name), { withFileTypes: true }).catch(() => [])
      for (const sub of subDirs) {
        if (!sub.isDirectory()) continue
        const candidate = join(base, dir.name, sub.name, exe)
        const exists = await access(candidate).then(() => true, () => false)
        if (exists) {
          process.env.PRODUCER_HEADLESS_SHELL_PATH = candidate
          return
        }
      }
    }
  }
}

export async function renderStoryVideo(
  composition: VideoComposition,
  directory: string,
  signal: AbortSignal,
  progress: (percent: number) => void
) {
  await ensureHeadlessShellPath()
  const project = join(directory, "composition")
  await mkdir(project)
  try {
    const styleFiles = ["src/styles/tokens.css", `${sourceDirectory}/composition.css`]
    const styles = await Promise.all(styleFiles.map((file) => readFile(file, "utf8")))
    const audio = join(project, "mix.wav")
    const [mixed, ...prepared] = await Promise.allSettled([
      mixAudio(composition, audio, signal),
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
    if (mixed.status === "rejected") throw mixed.reason
    const failure = prepared.find((item) => item.status === "rejected")
    if (failure?.status === "rejected") throw failure.reason
    signal.throwIfAborted()
    const hasAudio = mixed.value
    const quick = composition.motion === "scenes"
    // The scene renderer hands its own audio mix directly to FFmpeg.
    await writeFile(join(project, "index.html"), documentForComposition(composition, styles.join("\n"), hasAudio && !quick))
    const fps = composition.manifest.fps
    // The high profile keeps full-quality captures and uses a faster encoder
    // preset than standard. Keep the existing CRF independently of the preset.
    const quality = "high"
    const producerConfig = resolveConfig({
      fps,
      quality,
      ...(process.platform === "win32" && !process.env.PRODUCER_BROWSER_GPU_MODE
        ? { browserGpuMode: "auto" as const }
        : {}),
    })
    const output = join(directory, "story.mp4")
    if (quick) {
      await renderSceneVideo(composition, project, output, hasAudio ? audio : undefined, producerConfig, signal, progress)
      return
    }
    const job = createRenderJob({
      fps,
      quality,
      format: "mp4",
      workers: captureWorkerCount(composition.frames),
      producerConfig,
      useGpu: true,
      crf: 18,
    })
    await executeRenderJob(job, project, output, (job) => progress(job.progress), signal)
  } finally {
    await rm(project, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
  }
}
