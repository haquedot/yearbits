import type {
  CinematicSceneId,
  Season,
  StoryWorld,
} from "@/features/story-player/lib/story-manifest"

const camera = {
  arrival: [121, 100, 1.12],
  garden: [84, 115, 1.2],
  trail: [105, 116, 1.2],
  seasons: [96, 109, 1.18],
  bridge: [171, 121, 1.22],
  village: [228, 115, 1.2],
  projects: [172, 97, 1.08],
  rhythm: [159, 112, 1.06],
  clock: [161, 88, 1.06],
  badge: [236, 114, 1.18],
  finale: [160, 90, 1],
  departure: [175, 91, 1.02],
} as const satisfies Record<CinematicSceneId, readonly [number, number, number]>

const cast = {
  arrival: [64, 145],
  garden: [64, 145],
  trail: [132, 144],
  seasons: [94, 136],
  bridge: [207, 138],
  village: [247, 146],
  projects: [247, 146],
  rhythm: [216, 141],
  clock: [252, 142],
  badge: [252, 142],
  finale: [252, 142],
  departure: [319, 142],
} as const satisfies Record<CinematicSceneId, readonly [number, number]>

export const SEASON_FLORA = {
  spring: { flower: "var(--brand-coral)", leaf: "var(--story-grass-light)" },
  summer: { flower: "var(--story-lantern)", leaf: "var(--story-grass)" },
  autumn: { flower: "var(--story-wood)", leaf: "var(--story-autumn)" },
  winter: { flower: "var(--story-snow)", leaf: "var(--story-winter)" },
} as const satisfies Record<Season, { flower: string; leaf: string }>

const BRIDGE_START_X = 137
const BRIDGE_END_X = 205
const BRIDGE_SPAN = BRIDGE_END_X - BRIDGE_START_X

// The cat waits beside the developer on shore and follows the same bridge deck.
function catRestX(actorX: number) {
  return actorX > BRIDGE_END_X
    ? Math.max(BRIDGE_END_X + 1, actorX - 17)
    : Math.max(0, actorX - 17)
}

function interpolateActorPosition(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  t: number
): [number, number] {
  if (t <= 0) return [fromX, fromY]
  if (t >= 1) return [toX, toY]

  const crossesRiver =
    (fromX < BRIDGE_START_X && toX > BRIDGE_END_X) ||
    (fromX > BRIDGE_END_X && toX < BRIDGE_START_X)

  if (!crossesRiver) {
    return [lerp(fromX, toX, t), lerp(fromY, toY, t)]
  }

  const forward = fromX < toX
  const entryX = forward ? BRIDGE_START_X : BRIDGE_END_X
  const exitX = forward ? BRIDGE_END_X : BRIDGE_START_X
  const d1 = Math.hypot(entryX - fromX, 132 - fromY)
  const d2 = BRIDGE_SPAN
  const d3 = Math.hypot(toX - exitX, toY - 132)
  const total = Math.max(1, d1 + d2 + d3)
  const s = t * total

  if (s <= d1) {
    const local = d1 > 0 ? s / d1 : 1
    return [lerp(fromX, entryX, local), lerp(fromY, 132, local)]
  }
  if (s <= d1 + d2) {
    const local = (s - d1) / d2
    const x = lerp(entryX, exitX, local)
    const archRatio = (x - BRIDGE_START_X) / BRIDGE_SPAN
    return [x, 132 - 5 * Math.sin(Math.PI * archRatio)]
  }
  const local = d3 > 0 ? (s - d1 - d2) / d3 : 1
  return [lerp(exitX, toX, local), lerp(132, toY, local)]
}
const repositories = [
  [138, 118],
  [177, 102],
  [112, 98],
  [221, 105],
  [250, 110],
]
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount

export function seeded(seed: number, index: number) {
  return ((Math.imul(seed ^ (index + 1), 2654435761) >>> 8) % 1000) / 1000
}

export interface EnvironmentFrameInput {
  frame: number
  fps: number
  progress: number
  sceneId: CinematicSceneId
  previousId?: CinematicSceneId
  world: StoryWorld
  targetWorld: StoryWorld
  seed: number
  reducedMotion?: boolean
  skyPreview?: boolean
}

/** All motion is sampled from frames so playback, scrubbing and capture agree. */
export function sampleEnvironmentFrame({
  frame,
  fps,
  progress,
  sceneId,
  previousId,
  world,
  targetWorld,
  seed,
  reducedMotion,
  skyPreview,
}: EnvironmentFrameInput) {
  const seconds = reducedMotion ? 0 : frame / fps
  const [fromX, fromY, fromZoom] = camera[previousId ?? "finale"]
  const [toX, toY, toZoom] = camera[sceneId]
  const pan = clamp(progress / (sceneId === "finale" ? 0.8 : 0.62))
  const ease = pan * pan * (3 - 2 * pan)
  const [actorFromX, actorFromY] = previousId ? cast[previousId] : [7, 146]
  const [actorToX, actorToY] = cast[sceneId]
  const walk =
    sceneId === "bridge"
      ? clamp((progress - 0.65) / 0.35)
      : sceneId === "departure"
        ? clamp((progress - 0.19) / 0.78)
        : clamp(progress * 1.6)
  const [x, y] = interpolateActorPosition(
    actorFromX,
    actorFromY,
    actorToX,
    actorToY,
    walk
  )
  const walking =
    walk > 0 && walk < 1 && (actorFromX !== actorToX || actorFromY !== actorToY)
  const facing = actorFromX > actorToX ? -1 : 1
  const step = Math.floor(seconds * 8) % 4
  const actorDistance = Math.hypot(actorToX - actorFromX, actorToY - actorFromY)
  const catFromX = catRestX(actorFromX)
  const catToX = catRestX(actorToX)
  const catWalk = walk - 0.16 * Math.sin(Math.PI * walk)
  const [catX, catY] = interpolateActorPosition(catFromX, actorFromY, catToX, actorToY, catWalk)
  const isNight = world.sky === "night"

  const catPose =
    sceneId === "departure" && progress < 0.21
      ? "stretch"
      : walking
        ? "walk"
        : isNight
          ? "sleep"
          : sceneId === "village" || sceneId === "garden"
            ? "tap"
            : "sit"
  const seated = !walking && (sceneId !== "departure" || progress < 0.19)
  const hour = world.clockHour
  const targetHour = targetWorld.clockHour ?? hour ?? 0
  const clockTurn =
    !reducedMotion && !skyPreview && sceneId === "clock" && progress < 0.65
      ? lerp(180, (targetHour % 12) * 30 + 720, clamp(progress / 0.65))
      : ((hour ?? 0) % 12) * 30
  const petals = Array.from({ length: 12 }, (_, index) => {
    const drift =
      (seeded(seed, index) +
        seconds * (0.09 + seeded(seed, index + 38) * 0.1)) %
      1
    return {
      x: Math.round(309 - index * 9 - drift * 45 + Math.sin(drift * 9) * 6),
      y: Math.round(9 + index * 2 + drift * 103),
      angle: Math.floor(drift * 8) * 45,
      opacity: Math.min(0.76, drift * 4, (1 - drift) * 4),
    }
  })
  const ripples = Array.from({ length: 16 }, (_, index) => ({
    x: Math.round(
      seeded(seed, index * 5) * 335 - 4 + Math.sin(seconds * 1.7 + index) * 3
    ),
    y: 103 + ((index * 13) % 76),
    width: Math.round(8 + (index % 12) + Math.sin(seconds * 1.4 + index) * 3),
    opacity: 0.22 + (Math.sin(seconds * 1.2 + index) + 1) * 0.09,
  }))
  const flowers = Array.from({ length: world.flowers }, (_, index) => ({
    x: 12 + Math.floor(seeded(seed, index + 106) * 73),
    y: 127 + ((index * 7) % 23),
    tilt: Math.round(Math.sin(seconds * 2.3 + index) * 5),
    growth:
      sceneId === "garden"
        ? Math.max(
            0.2,
            clamp((progress / 0.72) * targetWorld.flowers - index + 0.28)
          )
        : 1,
    accent: index % 3,
  }))
  const grass = Array.from({ length: 17 }, (_, index) => ({
    x: index < 10 ? 5 + index * 12 : 208 + (index - 10) * 16,
    y: index < 10 ? 151 - Math.floor(index / 2) : 143 + ((index * 3) % 8),
    lean: Math.round(Math.sin(seconds * 2 + index * 0.72) * 7),
  }))

  return {
    camera: {
      centerX: lerp(fromX, toX, ease),
      centerY: lerp(fromY, toY, ease),
      zoom: lerp(fromZoom, toZoom, ease),
    },
    actor: {
      x,
      y,
      facing,
      step,
      stridePhase: walk * actorDistance / 12,
      walking,
      seated,
      badge: Boolean(world.badge),
      typing: sceneId === "garden",
      night: isNight,
    },
    cat: {
      x: catX,
      y: catY + 1,
      facing,
      pose: catPose,
      step,
      stridePhase: catWalk * Math.hypot(catToX - catFromX, actorToY - actorFromY) / 8,
    },
    foliage: SEASON_FLORA[world.season],
    flowers,
    grass,
    petals,
    ripples,
    steam: seated
      ? Array.from({ length: 3 }, (_, i) => {
          const lift = (seconds * 0.65 + i / 3) % 1
          return {
            x: Math.round(x + facing * 14 + Math.sin(lift * 4) * 1.6),
            y: Math.round(y - 5 - lift * 12),
            opacity: (1 - lift) * 0.68,
          }
        })
      : [],
    seeds:
      sceneId === "garden" && progress < 0.76
        ? Array.from({ length: 5 }, (_, i) => {
            const flight = (seconds * 1.5 + i / 5) % 1
            return {
              x: Math.round(x + 10 + (i - 2) * 7 * flight),
              y: Math.round(y - 3 - Math.sin(flight * Math.PI) * (8 + 2 * i)),
              opacity: 1 - flight,
            }
          })
        : [],
    repositoryIslands: world.repositories.flatMap((size, index) =>
      size > 0 && repositories[index]
        ? [
            {
              x: repositories[index][0],
              y: repositories[index][1],
              size: Math.max(4, size),
              main: index === 0,
            },
          ]
        : []
    ),
    weekdayIslands: world.weekdays.map((size, index) => ({
      x: 50 + index * 35,
      y: 168 + (index % 2) * 3,
      size: 4 + size,
      main: index === world.peakWeekday && size > 0,
    })),
    clockTurn,
    badgeParts:
      world.badge && sceneId === "badge" ? clamp((progress - 0.52) / 0.3) : 0,
  }
}

export type EnvironmentFrame = ReturnType<typeof sampleEnvironmentFrame>
