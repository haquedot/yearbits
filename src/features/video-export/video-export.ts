import { z } from "zod"

import type { AudioTrack } from "@/features/audio/story-audio-timeline"
import type { StoryManifest } from "@/features/story-player/lib/story-manifest"
import { isValidIanaTimezone } from "@/lib/timezone"

export const VIDEO_ASPECTS = ["portrait", "landscape", "square"] as const
export const VIDEO_RESOLUTIONS = ["1080p", "720p"] as const
export const VIDEO_DURATIONS = ["full", "short"] as const
export const VIDEO_MOTION = ["scenes", "animated"] as const
export const SHORT_VIDEO_SECONDS = 30

export const videoExportSchema = z.strictObject({
  username: z.string().trim().min(1).max(100),
  year: z.number().int(),
  aspect: z.enum(VIDEO_ASPECTS),
  resolution: z.enum(VIDEO_RESOLUTIONS),
  duration: z.enum(VIDEO_DURATIONS),
  motion: z.enum(VIDEO_MOTION).optional(),
  timezone: z.string().max(100).refine(
    (zone) => zone === "UTC" || (/^[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)+$/.test(zone) && isValidIanaTimezone(zone)),
    "Choose a valid IANA time zone."
  ),
  includePrivate: z.boolean(),
  audio: z.strictObject({ music: z.boolean(), ambience: z.boolean(), effects: z.boolean() }),
})

export type VideoExportOptions = z.infer<typeof videoExportSchema>

export function videoDimensions(aspect: VideoExportOptions["aspect"], resolution: VideoExportOptions["resolution"]) {
  const short = resolution === "1080p" ? 1080 : 720
  const long = resolution === "1080p" ? 1920 : 1280
  switch (aspect) {
    case "portrait": return { width: short, height: long }
    case "landscape": return { width: long, height: short }
    case "square": return { width: short, height: short }
  }
}

export type VideoJobStatus = "queued" | "rendering" | "ready" | "failed" | "cancelled"

export interface VideoJobView {
  id: string
  status: VideoJobStatus
  progress: number
  expiresAt: number | null
  error?: string
}

export interface VideoComposition {
  manifest: StoryManifest
  username: string
  displayName: string
  asOf: string
  aspect: VideoExportOptions["aspect"]
  motion?: (typeof VIDEO_MOTION)[number]
  size: { width: number; height: number }
  frames: number
  audio: Record<AudioTrack, boolean>
}

export function compositionFrames(manifest: StoryManifest, duration: VideoExportOptions["duration"]) {
  return duration === "short" ? Math.min(SHORT_VIDEO_SECONDS * manifest.fps, manifest.totalFrames) : manifest.totalFrames
}

export function sourceFrame(composition: VideoComposition, seconds: number) {
  const outputFrame = Math.max(0, Math.min(composition.frames - 1, Math.round(seconds * composition.manifest.fps)))
  return Math.round(outputFrame * (composition.manifest.totalFrames - 1) / Math.max(1, composition.frames - 1))
}
