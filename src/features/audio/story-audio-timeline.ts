import type { StoryManifest } from "@/features/story-player/lib/story-manifest"

export const AUDIO_TRACKS = ["music", "ambience", "effects"] as const
export type AudioTrack = (typeof AUDIO_TRACKS)[number]
export const DEFAULT_AUDIO_MIX = { music: true, ambience: true, effects: true }
export const AUDIO_ASSETS = {
  score: "garden-score",
  birds: "morning-birds",
  wind: "meadow-wind",
  water: "lake-water",
  insects: "night-insects",
  steps: "grass-steps",
  pixels: "keys-and-pixels",
  lantern: "lantern-chime",
  bridge: "bridge-merge",
  repair: "village-repair",
  badge: "badge-reveal",
  waterfall: "waterfall-reveal",
} as const satisfies Record<string, string>

export type AudioAsset = keyof typeof AUDIO_ASSETS

export interface StoryAudioClip {
  asset: AudioAsset
  track: AudioTrack
  start: number
  end: number
  loop: boolean
  gain: number
  fadeIn: number
  fadeOut: number
}

export interface StoryAudioTimeline {
  duration: number
  clips: StoryAudioClip[]
}

type Layer = readonly [AudioAsset, number]
type Accent = readonly [fraction: number, asset: AudioAsset, gain: number]

const birds = ["birds", 0.42] as const
const wind = ["wind", 0.43] as const
const water = ["water", 0.47] as const
const insects = ["insects", 0.38] as const
const crossfade = 0.8

// Fractions keep accents attached to the corresponding animation when a scene is omitted.
const accents: Record<string, readonly Accent[]> = {
  birds: [
    [0.1, "steps", 0.42],
    [0.62, "pixels", 0.28],
  ],
  bloom: [
    [0.15, "pixels", 0.55],
    [0.47, "pixels", 0.39],
  ],
  footsteps: [
    [0.14, "steps", 0.49],
    [0.43, "steps", 0.46],
    [0.72, "lantern", 0.5],
  ],
  bridge: [
    [0.2, "bridge", 0.56],
    [0.54, "bridge", 0.43],
    [0.74, "steps", 0.43],
  ],
  repair: [
    [0.2, "repair", 0.55],
    [0.5, "repair", 0.5],
  ],
  islands: [
    [0.25, "waterfall", 0.56],
    [0.62, "lantern", 0.42],
  ],
  rhythm: [[0.53, "lantern", 0.39]],
  badge: [[0.52, "badge", 0.57]],
  pullback: [
    [0.24, "waterfall", 0.46],
    [0.52, "badge", 0.52],
  ],
  "water-fade": [[0.29, "steps", 0.34]],
}

export function buildStoryAudioTimeline(
  manifest: StoryManifest
): StoryAudioTimeline {
  const duration = manifest.totalFrames / manifest.fps
  const clips: StoryAudioClip[] = [
    {
      asset: "score",
      track: "music",
      start: 0,
      end: duration,
      loop: false,
      gain: 0.76,
      fadeIn: 0.45,
      fadeOut: Math.min(3.8, duration / 3),
    },
  ]
  const spans: { start: number; end: number; layers: readonly Layer[] }[] = []

  for (const scene of manifest.scenes) {
    const start = scene.startFrame / manifest.fps
    const length = scene.durationFrames / manifest.fps
    const end = start + length
    const isNight = scene.world.sky === "night"
    const localLayers = isNight ? [insects, water] : [birds, wind]

    switch (scene.id) {
      case "arrival":
        spans.push({ start, end, layers: [birds] })
        break
      case "seasons":
        for (const [i, layers] of [
          [birds, wind],
          [birds],
          [wind, water],
          [wind],
        ].entries()) {
          spans.push({
            start: start + length * i * 0.1875,
            end: i === 3 ? end : start + length * (i + 1) * 0.1875,
            layers,
          })
        }
        break
      case "bridge":
      case "projects":
        spans.push({ start, end, layers: [wind, water] })
        break
      case "clock":
        spans.push(
          { start, end: start + length * 0.65, layers: [wind, water] },
          { start: start + length * 0.65, end, layers: localLayers }
        )
        break
      case "departure":
        spans.push({ start, end, layers: [water, wind] })
        break
      default:
        spans.push({ start, end, layers: localLayers })
    }
  }

  // A layer shared by adjacent spans loops through their boundary.
  const active = new Map<AudioAsset, StoryAudioClip>()
  for (const [index, span] of spans.entries()) {
    const next = new Map<AudioAsset, StoryAudioClip>()
    for (const [asset, gain] of span.layers) {
      const prior = active.get(asset)
      const endsStory = index === spans.length - 1
      const end = Math.min(duration, span.end + (endsStory ? 0 : crossfade))
      const fadeOut = endsStory
        ? Math.min(3.6, span.end - span.start)
        : crossfade
      const clip = prior ?? {
        asset,
        track: "ambience",
        start: span.start,
        end,
        loop: true,
        gain,
        fadeIn: Math.min(crossfade, span.end - span.start),
        fadeOut,
      }
      if (!prior) clips.push(clip)
      clip.end = end
      clip.fadeOut = fadeOut
      next.set(asset, clip)
    }
    active.clear()
    for (const [asset, clip] of next) active.set(asset, clip)
  }

  const lengths = new Map(
    manifest.scenes.map((scene) => [scene.startFrame, scene.durationFrames])
  )
  for (const { cue, frame } of manifest.audioCues) {
    const length = lengths.get(frame)
    if (length === undefined) continue
    for (const [fraction, asset, gain] of accents[cue] ?? []) {
      const start = (frame + Math.round(length * fraction)) / manifest.fps
      clips.push({
        asset,
        track: "effects",
        start,
        end: Math.min(duration, start + 1.8),
        loop: false,
        gain,
        fadeIn: 0.016,
        fadeOut: 0.05,
      })
    }
  }

  return { duration, clips }
}

export function planAudioClip(
  clip: StoryAudioClip,
  position: number,
  bufferDuration: number
) {
  const from = Math.max(clip.start, position)
  const until = Math.min(
    clip.end,
    clip.loop ? clip.end : clip.start + bufferDuration
  )
  if (from >= until || bufferDuration <= 0) return null

  const fadeInEnd = Math.min(until, clip.start + clip.fadeIn)
  const fadeOutStart = Math.max(fadeInEnd, until - clip.fadeOut)
  const gainAt = (time: number) =>
    time < fadeInEnd
      ? (clip.gain * (time - clip.start)) / (fadeInEnd - clip.start)
      : time > fadeOutStart
        ? (clip.gain * (until - time)) / (until - fadeOutStart)
        : clip.gain
  const elapsed = from - clip.start
  return {
    delay: from - position,
    offset: clip.loop ? elapsed % bufferDuration : elapsed,
    duration: until - from,
    gain: gainAt(from),
    ramps: [fadeInEnd, fadeOutStart, until]
      .filter(
        (time, index, times) =>
          time > from && (index === 0 || time > times[index - 1])
      )
      .map((time) => ({
        at: time - position,
        gain: time === until ? 0 : gainAt(time),
      })),
  }
}
