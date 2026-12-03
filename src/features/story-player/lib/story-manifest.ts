import type { Coverage, SeriesPoint } from "@/features/wrapped"

export const STORY_FPS = 30
export const SKY_PHASES = ["morning", "day", "sunset", "night"] as const
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const

export type SkyPhase = (typeof SKY_PHASES)[number]
export type Season = (typeof SEASONS)[number]
export type CinematicSceneId =
  | "arrival"
  | "garden"
  | "trail"
  | "seasons"
  | "bridge"
  | "village"
  | "projects"
  | "rhythm"
  | "clock"
  | "badge"
  | "finale"
  | "departure"

export interface StoryFact {
  label: string
  value: string | number
  unit?: string
}

export interface StoryWorld {
  flowers: number
  stones: number
  litFrom: number
  litTo: number
  calendar: boolean
  bridge: number
  village: boolean
  repairs: number
  repositories: number[]
  weekdays: number[]
  peakWeekday: number | null
  clockHour: number | null
  badge: string | null
  sky: SkyPhase
  season: Season
}

export const EMPTY_STORY_WORLD: StoryWorld = {
  flowers: 0,
  stones: 0,
  litFrom: 0,
  litTo: 0,
  calendar: false,
  bridge: 0,
  village: false,
  repairs: 0,
  repositories: [],
  weekdays: [],
  peakWeekday: null,
  clockHour: null,
  badge: null,
  sky: "night",
  season: "spring",
}

export interface CinematicScene {
  id: CinematicSceneId
  title: string
  narration: string
  coverage?: Coverage
  disclosure?: string
  facts: StoryFact[]
  startFrame: number
  durationFrames: number
  world: StoryWorld
}

/** Versioned and JSON-safe. Contains display aggregates, never provider payloads. */
export interface StoryManifest {
  version: 1
  fps: typeof STORY_FPS
  totalFrames: number
  seed: number
  year: number
  timezone: string
  coverage: Coverage
  scope: "public" | "owner-aggregate"
  calendar: SeriesPoint[]
  scenes: CinematicScene[]
  audioCues: { frame: number; cue: string }[]
}

export function skyForHour(hour: number): SkyPhase {
  if (hour < 5 || hour >= 21) return "night"
  if (hour < 9) return "morning"
  if (hour < 17) return "day"
  return "sunset"
}

export function worldAtFrame(manifest: StoryManifest, frame: number) {
  const boundedFrame = Math.max(
    0,
    Math.min(Math.floor(frame), manifest.totalFrames - 1)
  )
  const index = manifest.scenes.findIndex(
    (scene) => boundedFrame < scene.startFrame + scene.durationFrames
  )
  const scene = manifest.scenes[index]
  const previous = manifest.scenes[index - 1]
  const progress =
    (boundedFrame - scene.startFrame) / Math.max(1, scene.durationFrames - 1)
  // Complete construction ahead of the cut so the next scene inherits a stable world.
  const build = Math.min(1, progress / 0.72)
  const grow = (from: number, to: number) =>
    Math.floor(from + (to - from) * build)
  const start = previous?.world ?? EMPTY_STORY_WORLD
  const end = scene.world
  const clockStep = Math.min(3, Math.floor(progress * 6))
  const clockHour =
    scene.id === "clock" && progress < 0.65
      ? [6, 12, 18, 22][clockStep]
      : end.clockHour

  return {
    scene,
    previous,
    progress,
    world: {
      ...end,
      flowers: grow(start.flowers, end.flowers),
      stones: grow(start.stones, end.stones),
      bridge: grow(start.bridge, end.bridge),
      repairs: grow(start.repairs, end.repairs),
      calendar: end.calendar,
      repositories: end.repositories.map((size, i) =>
        grow(start.repositories[i] ?? 0, size)
      ),
      weekdays: end.weekdays.map((size, i) =>
        grow(start.weekdays[i] ?? 0, size)
      ),
      badge: progress >= 0.52 ? end.badge : start.badge,
      clockHour,
      sky:
        scene.id === "clock" && clockHour !== null
          ? skyForHour(clockHour)
          : progress < 0.24
            ? start.sky
            : end.sky,
      season:
        scene.id === "seasons" && progress < 0.75
          ? SEASONS[Math.floor(progress / 0.1875)]
          : end.season,
    } satisfies StoryWorld,
  }
}
