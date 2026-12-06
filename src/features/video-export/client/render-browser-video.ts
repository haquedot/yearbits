import { createElement } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { CinematicLandscape } from "@/components/ui/cinematic-landscape"
import { StoryAudioPlayer } from "@/features/audio/story-audio-player"
import { buildStoryAudioTimeline, DEFAULT_AUDIO_MIX } from "@/features/audio/story-audio-timeline"
import { formatStoryFactValue, SCENE_META } from "@/features/story-player/lib/scene-presentation"
import { worldAtFrame, type StoryManifest } from "@/features/story-player/lib/story-manifest"

import { drawPortrait, readPortraitPalette } from "./draw-video-portrait"

const preferredFormats = [
  "video/mp4;codecs=avc1.420034,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp8,opus",
  "video/webm",
]
const captureFps = 24
const xmlEntities: Record<string, string> = { "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" }

export interface BrowserVideoInput {
  manifest: StoryManifest
  username: string
  displayName: string
  asOf: string
}

function readAsset(url: string, signal: AbortSignal): Promise<string> {
  return fetch(url, { signal }).then(async (response) => {
    if (!response.ok) throw new Error("A story illustration could not load. Please retry.")
    const blob = await response.blob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error("A story illustration could not be read."))
      reader.readAsDataURL(blob)
    })
  })
}

function loadFrameImage(markup: string, signal: AbortSignal): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }))
  const image = new Image()
  return new Promise<HTMLImageElement>((resolve, reject) => {
    function abort() {
      image.removeAttribute("src")
      reject(signal.reason)
    }
    if (signal.aborted) {
      reject(signal.reason)
      return
    }
    signal.addEventListener("abort", abort, { once: true })
    image.onload = () => {
      signal.removeEventListener("abort", abort)
      resolve(image)
    }
    image.onerror = () => {
      signal.removeEventListener("abort", abort)
      reject(new Error("A story frame could not be drawn. Please retry."))
    }
    image.src = url
  }).finally(() => URL.revokeObjectURL(url))
}

function nextFrame(signal: AbortSignal): Promise<number> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }
    function abort() {
      cancelAnimationFrame(id)
      reject(signal.reason)
    }
    const id = requestAnimationFrame((time) => {
      signal.removeEventListener("abort", abort)
      resolve(time)
    })
    signal.addEventListener("abort", abort, { once: true })
  })
}

export async function renderBrowserVideo(
  input: BrowserVideoInput,
  audioContext: AudioContext,
  signal: AbortSignal,
  onProgress: (percent: number) => void
): Promise<Blob> {
  const { manifest } = input
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d", { alpha: false })
  if (!context || !canvas.captureStream || typeof MediaRecorder === "undefined") {
    throw new Error("This browser cannot record a video. Try a current version of Chrome, Edge, Firefox, or Safari.")
  }
  canvas.width = 1080
  canvas.height = 1920
  context.scale(2, 2)
  const duration = manifest.totalFrames / manifest.fps
  if (duration <= 0 || !manifest.scenes.length) throw new Error("There are no story scenes to export.")

  const playback = new AbortController()
  const runSignal = AbortSignal.any([signal, playback.signal])
  const stopInBackground = () => {
    if (document.hidden) playback.abort(new Error("The video stopped when this tab was hidden. Keep it open and try again."))
  }
  stopInBackground()
  runSignal.throwIfAborted()
  document.addEventListener("visibilitychange", stopInBackground)
  const holder = document.createElement("div")
  const root = createRoot(holder)
  const assets = new Map<string, Promise<string>>()
  const serializer = new XMLSerializer()
  const styles = getComputedStyle(document.documentElement)
  const tokens = new Map<string, string>()
  const palette = readPortraitPalette(styles)
  const destination = audioContext.createMediaStreamDestination()
  const sound = new StoryAudioPlayer(audioContext, destination)
  const timeline = buildStoryAudioTimeline(manifest)
  let stream: MediaStream | undefined
  let recorder: MediaRecorder | undefined

  function asset(url: string) {
    let pending = assets.get(url)
    if (!pending) {
      pending = readAsset(url, runSignal)
      assets.set(url, pending)
    }
    return pending
  }

  async function drawFrame(frame: number) {
    runSignal.throwIfAborted()
    const { scene, previous, progress, world } = worldAtFrame(manifest, frame)
    flushSync(() => root.render(createElement(CinematicLandscape, {
      world, sceneId: scene.id, previousId: previous?.id, progress, seed: manifest.seed,
      calendar: manifest.calendar, frame, fps: manifest.fps, targetWorld: scene.world,
      reducedMotion: false, showOverlay: false,
    })))
    const source = holder.querySelector("svg")
    if (!source) throw new Error("There is no story artwork to record.")
    const svg = source.cloneNode(true) as SVGSVGElement
    svg.setAttribute("width", "960")
    svg.setAttribute("height", "540")
    await Promise.all(Array.from(svg.querySelectorAll("image")).map(async (image) => {
      const url = image.getAttribute("href")
      if (url?.startsWith("/assets/")) image.setAttribute("href", await asset(url))
    }))
    const markup = serializer.serializeToString(svg).replace(/var\((--[\w-]+)\)/g, (original, name: string) => {
      if (!tokens.has(name)) {
        const value = styles.getPropertyValue(name).trim()
        tokens.set(name, value.replace(/[&"<>]/g, (character) => xmlEntities[character]))
      }
      return tokens.get(name) || original
    })
    const image = await loadFrameImage(markup, runSignal)
    drawPortrait(context!, palette, image, {
      year: manifest.year, username: input.username, displayName: input.displayName, asOf: input.asOf,
      privateTotals: manifest.scope === "owner-aggregate",
      chapter: SCENE_META[scene.id].chapter,
      title: scene.title, narration: scene.narration,
      facts: scene.facts.map((fact) => ({ label: fact.label, value: formatStoryFactValue(fact) })),
      progress: (frame + 1) / manifest.totalFrames,
    })
  }

  try {
    await Promise.all([sound.load(timeline, runSignal), document.fonts.ready, drawFrame(0)])
    runSignal.throwIfAborted()
    stream = canvas.captureStream(captureFps)
    stream.addTrack(destination.stream.getAudioTracks()[0])
    for (const mimeType of preferredFormats) {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue
      try {
        recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 })
        break
      } catch {
        // The codec can be advertised but unavailable at this resolution.
      }
    }
    if (!recorder) throw new Error("No compatible MP4 or WebM recorder is available in this browser.")

    const chunks: Blob[] = []
    const finished = new Promise<Blob>((resolve) => {
      recorder!.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
      recorder!.onstop = () => resolve(new Blob(chunks, { type: recorder!.mimeType.split(";")[0] }))
    })
    recorder.onerror = () => playback.abort(new Error("This browser could not encode the video. Please retry."))
    recorder.start(1000)
    const startedAt = performance.now()
    sound.mix(0.85, DEFAULT_AUDIO_MIX)
    sound.sync(timeline, 0, 0)
    let lastFrame = 0
    let lastPercent = -1
    while (true) {
      const elapsed = ((await nextFrame(runSignal)) - startedAt) / 1000
      if (elapsed >= duration) break
      const frame = Math.min(manifest.totalFrames - 1, Math.floor(elapsed * captureFps) * manifest.fps / captureFps)
      if (frame <= lastFrame) continue
      await drawFrame(Math.floor(frame))
      lastFrame = frame
      const percent = Math.floor(elapsed / duration * 100)
      if (percent !== lastPercent) onProgress(percent)
      lastPercent = percent
    }
    recorder.stop()
    const blob = await finished
    runSignal.throwIfAborted()
    if (!blob.size) throw new Error("The browser produced an empty recording. Please retry.")
    return blob
  } finally {
    playback.abort()
    if (recorder && recorder.state !== "inactive") recorder.stop()
    stream?.getTracks().forEach((track) => track.stop())
    destination.stream.getTracks().forEach((track) => track.stop())
    sound.dispose()
    root.unmount()
    document.removeEventListener("visibilitychange", stopInBackground)
  }
}
