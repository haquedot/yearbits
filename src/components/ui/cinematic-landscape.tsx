import type { SeriesPoint } from "@/features/wrapped"
import type {
  CinematicSceneId,
  StoryWorld,
} from "@/features/story-player/lib/story-manifest"

const camera = {
  arrival: [121, 100, 1.12],
  garden: [76, 116, 1.23],
  trail: [105, 116, 1.2],
  seasons: [93, 109, 1.18],
  bridge: [171, 121, 1.22],
  village: [233, 115, 1.23],
  projects: [172, 97, 1.08],
  rhythm: [159, 126, 1.08],
  clock: [161, 88, 1.06],
  badge: [230, 116, 1.2],
  finale: [160, 90, 1],
  departure: [175, 91, 1.02],
} as const satisfies Record<CinematicSceneId, readonly [number, number, number]>

const cast = {
  arrival: [64, 145],
  garden: [64, 145],
  trail: [132, 146],
  seasons: [94, 136],
  bridge: [207, 144],
  village: [247, 152],
  projects: [247, 152],
  rhythm: [197, 166],
  clock: [229, 151],
  badge: [229, 151],
  finale: [229, 151],
  departure: [319, 146],
} as const satisfies Record<CinematicSceneId, readonly [number, number]>

const repositoryPositions = [
  [138, 118],
  [177, 102],
  [112, 98],
  [221, 105],
  [250, 110],
]
const blossom = [
  "var(--brand-coral)",
  "var(--story-lantern)",
  "var(--story-snow)",
]
const heat = [
  "var(--heatmap-0)",
  "var(--heatmap-1)",
  "var(--heatmap-2)",
  "var(--heatmap-3)",
  "var(--heatmap-4)",
]

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t
}

function seeded(seed: number, index: number) {
  return ((Math.imul(seed ^ (index + 1), 2654435761) >>> 8) % 1000) / 1000
}

function CameraIsland({
  x,
  y,
  size,
  lit = false,
  branches = false,
}: {
  x: number
  y: number
  size: number
  lit?: boolean
  branches?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M${-size} 0h${size * 2}v4h-3v3h-${size * 2 - 6}v-3h-3Z`}
        fill="var(--story-earth)"
      />
      <path
        d={`M${-size} 0h3v-3h${size * 2 - 6}v3h3v3h-${size * 2}Z`}
        fill={lit ? "var(--story-grass-light)" : "var(--story-grass)"}
      />
      {lit && <path d="M-2-3v-5h4v5Z" fill="var(--story-lantern)" />}
      {branches && (
        <path d="M0-3v-9h2v-3h8v3h3v4H4v5Z" fill="var(--brand-coral)" />
      )}
    </g>
  )
}

function DeveloperAndCat({
  x,
  y,
  step,
  seated,
  badge,
}: {
  x: number
  y: number
  step: number
  seated: boolean
  badge: boolean
}) {
  return (
    <g transform={`translate(${Math.round(x)} ${Math.round(y)})`}>
      <path
        d="M-11 1h23v2h-23zM-22 2h10v2h-10Z"
        fill="var(--story-ink)"
        opacity=".24"
      />
      <path d="M-6-21H2v3h3v8H2v2h-8v-3h-2v-7h2Z" fill="var(--story-wood)" />
      <path d="M-7-22h9v2h3v4h-4v-2h-5v5h-4v-7h1Z" fill="var(--story-ink)" />
      <path d="M-6-11H2v3h2v7h-11v-7h1Z" fill="var(--brand-red)" />
      <path d="M-10-9h5v9h-5Z" fill="var(--story-earth)" />
      {badge && <path d="M-9-7h3v3h-3Z" fill="var(--story-lantern)" />}
      <path
        d={
          seated
            ? "M-5-2H4v2h6v2H-5Z"
            : `M-5-2h4v${3 + step}h-4zM0-2h4v${5 - step}H0Z`
        }
        fill="var(--story-ink)"
      />
      {seated && <path d="M5-5h7v4H6v2H2v-2h3Z" fill="var(--story-snow)" />}
      <path
        d="M-20-3h5v-3h2v2h2v5h-10v-2h-3v-4h2v3h2Z"
        fill="var(--story-cat)"
      />
      <path d="M-13-2h1v1h-1z" fill="var(--story-ink)" />
    </g>
  )
}

export function CinematicLandscape({
  world,
  sceneId,
  previousId,
  progress,
  seed,
  calendar,
  bridgeTotal,
}: {
  world: StoryWorld
  sceneId: CinematicSceneId
  previousId?: CinematicSceneId
  progress: number
  seed: number
  calendar: SeriesPoint[]
  bridgeTotal: number
}) {
  const [fromX, fromY, fromZoom] = camera[previousId ?? "finale"]
  const [toX, toY, toZoom] = camera[sceneId]
  const pan = Math.min(1, progress / (sceneId === "finale" ? 0.8 : 0.62))
  const ease = pan * pan * (3 - 2 * pan)
  const zoom = lerp(fromZoom, toZoom, ease)
  const centerX = lerp(fromX, toX, ease)
  const centerY = lerp(fromY, toY, ease)
  const [actorFromX, actorFromY] = previousId ? cast[previousId] : [7, 146]
  const [actorToX, actorToY] = cast[sceneId]
  const walk =
    sceneId === "bridge"
      ? Math.max(0, (progress - 0.65) / 0.35)
      : Math.min(1, progress * 1.6)
  const walkX = lerp(actorFromX, actorToX, walk)
  const walkY = lerp(actorFromY, actorToY, walk)
  const walking =
    walk < 1 && (actorFromX !== actorToX || actorFromY !== actorToY)
  const isNight = world.sky === "night"
  const seasonColor = `var(--story-${world.season})`
  const clockAngle = world.clockHour === null ? 0 : (world.clockHour % 12) * 30

  return (
    <svg
      viewBox="0 0 320 180"
      className="block aspect-video w-full bg-card"
      aria-hidden="true"
      shapeRendering="crispEdges"
      data-story-sky={world.sky}
      data-story-season={world.season}
      data-story-structures={Object.entries(world)
        .filter(
          ([, value]) =>
            value === true ||
            (typeof value === "number" && value > 0) ||
            (Array.isArray(value) && value.some(Boolean))
        )
        .map(([key]) => key)
        .join(" ")}
    >
      <rect
        width="320"
        height="180"
        fill={isNight ? "var(--story-water-night)" : "var(--story-water)"}
      />
      <g
        transform={`translate(160 90) scale(${zoom}) translate(${-centerX} ${-centerY})`}
      >
        <rect
          x="-96"
          y="-70"
          width="512"
          height="170"
          fill={`var(--story-sky-${world.sky})`}
        />
        <image
          href="/assets/home/yearbits-modal-background-export.png"
          x="-48"
          y="-20"
          width="368"
          height="368"
        />
        <rect
          x="-96"
          y="98"
          width="512"
          height="152"
          fill={isNight ? "var(--story-water-night)" : "var(--story-water)"}
        />
        <rect
          x="-96"
          y="-70"
          width="512"
          height="168"
          fill={`var(--story-sky-${world.sky})`}
          opacity={
            { morning: 0.28, day: 0.02, sunset: 0.4, night: 0.7 }[world.sky]
          }
        />
        {Array.from({ length: isNight ? 34 : 16 }, (_, i) => (
          <rect
            key={i}
            x={Math.floor(seeded(seed, i * 5) * 335) - 4}
            y={isNight ? 10 + ((i * 7) % 56) : 103 + ((i * 13) % 76)}
            width={isNight ? 1 + (i % 2) : 8 + (i % 12)}
            height={isNight ? 1 + (i % 2) : 1}
            fill="var(--story-snow)"
            opacity={isNight ? 0.85 : 0.32}
          />
        ))}

        <path
          d="M-18 111H12v-5h76v5h35v5h11v9h12v12h-7v12h-19v6h-31v6H-18Z"
          fill="var(--story-earth)"
        />
        <path
          d="M-18 108H12v-5h76v5h35v5h11v9h12v12h-7v10h-19v5h-31v6H-18Z"
          fill={seasonColor}
        />
        <path
          d="M-18 112h34v-5h70v5h35v5h10v4H39v6h-57Z"
          fill="var(--story-grass-light)"
          opacity=".48"
        />
        <path
          d="M198 129h13v-8h36v-8h88v47h-53v-5h-53v-5h-21v-5h-10Z"
          fill="var(--story-earth)"
        />
        <path
          d="M198 126h13v-8h36v-8h88v44h-53v-5h-53v-5h-21v-5h-10Z"
          fill={seasonColor}
        />
        <path
          d="M202 134h19v-5h58v-4h55v5h-55v4h-58v5h-19Z"
          fill="var(--story-wood)"
          opacity=".58"
        />

        {world.calendar &&
          calendar
            .slice(
              0,
              sceneId === "seasons"
                ? Math.ceil(calendar.length * Math.min(1, progress / 0.75))
                : undefined
            )
            .map(({ x, y, level }, i) => (
              <rect
                key={x}
                x={14 + Math.floor(i / 7) * 2}
                y={108 + (i % 7) * 2}
                width="1.65"
                height="1.65"
                fill={
                  level === "future"
                    ? "var(--heatmap-future)"
                    : y === null
                      ? "var(--heatmap-unknown)"
                      : heat[typeof level === "number" ? level : Math.min(y, 4)]
                }
              />
            ))}
        {Array.from({ length: world.flowers }, (_, i) => {
          const x = 12 + Math.floor(seeded(seed, i + 106) * 73)
          const y = 127 + ((i * 7) % 23)
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M0-4h1v6h-1ZM1 0h2v1H1Z" fill="var(--story-grass)" />
              <path
                d="M-1-5h3v1h1v2H2v1h-3v-1h-1v-2h1Z"
                fill={
                  world.season === "winter"
                    ? "var(--story-snow)"
                    : blossom[i % blossom.length]
                }
              />
              <rect y="-4" width="1" height="2" fill="var(--story-lantern)" />
            </g>
          )
        })}
        {Array.from({ length: world.stones }, (_, i) => (
          <rect
            key={i}
            x={42 + i * 2.8}
            y={145 - Math.floor(i / 5) + (i % 4 === 0 ? 1 : 0)}
            width="2.4"
            height="2"
            fill={
              i >= world.litFrom && i < world.litTo
                ? "var(--story-lantern)"
                : "var(--story-snow)"
            }
          />
        ))}
        {world.stones > 0 && world.litTo > 0 && (
          <path
            transform={`translate(${42 + Math.min(world.litTo - 1, world.stones - 1) * 2.8} 135)`}
            d="M0 0h3v3H2v4H1V3H0Z"
            fill="var(--story-lantern)"
          />
        )}
        {world.bridge > 0 && (
          <g>
            {Array.from({ length: world.bridge }, (_, index) => {
              const slot =
                index % 2 === 0 ? index / 2 : bridgeTotal - 1 - (index - 1) / 2
              const width = 68 / bridgeTotal
              return (
                <g
                  key={index}
                  transform={`translate(${137 + slot * width} ${130 + Math.floor(Math.abs(bridgeTotal / 2 - slot) / 3)})`}
                >
                  <rect
                    y="5"
                    width={width}
                    height="3"
                    fill="var(--story-earth)"
                  />
                  <rect
                    width={width - 0.5}
                    height="6"
                    fill="var(--story-wood)"
                  />
                  <rect
                    width={width - 0.5}
                    height="1"
                    fill="var(--story-lantern)"
                    opacity=".68"
                  />
                  {slot % 3 === 0 && (
                    <rect
                      width="2"
                      height="9"
                      y="-1"
                      fill="var(--story-earth)"
                    />
                  )}
                </g>
              )
            })}
          </g>
        )}
        {world.village &&
          Array.from({ length: 4 }, (_, i) => {
            const x = 219 + i * 22
            const y = 128 - (i % 2) * 7
            const restored = i < world.repairs
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <path
                  d="M-6 8H13v2H-6Z"
                  fill="var(--story-earth)"
                  opacity=".5"
                />
                <path d="M-4-5H11v13H-4Z" fill="var(--story-snow)" />
                <path
                  d="M-7-3v-2h3v-3h3v-3h8v3h3v3h3v2Z"
                  fill={
                    restored ? "var(--brand-deep-red)" : "var(--story-earth)"
                  }
                />
                <path
                  d="M0 0h3v4H0ZM6 0h3v4H6Z"
                  fill={restored ? "var(--story-lantern)" : "var(--story-ink)"}
                />
                <path d="M4 3h2v5H4Z" fill="var(--story-wood)" />
              </g>
            )
          })}
        {world.repositories.map(
          (size, i) =>
            size > 0 && (
              <CameraIsland
                key={i}
                x={repositoryPositions[i][0]}
                y={repositoryPositions[i][1]}
                size={Math.max(4, size)}
                lit={i === 0}
                branches={i === 0}
              />
            )
        )}
        {world.weekdays.map((size, i) => (
          <CameraIsland
            key={i}
            x={50 + i * 35}
            y={168 + (i % 2) * 3}
            size={4 + size}
            lit={i === world.peakWeekday && size > 0}
          />
        ))}
        {sceneId === "clock" && world.clockHour !== null && (
          <g transform="translate(153 50)" shapeRendering="geometricPrecision">
            <path
              d="M-12-21h24v4h5v5h4v24h-4v5h-5v4h-24v-4h-5v-5h-4v-24h4v-5h5Z"
              fill="var(--story-snow)"
              stroke="var(--story-earth)"
              strokeWidth="2"
            />
            <path
              d="M-1-17h2v4h-2zM-1 13h2v4h-2zM-17-1h4v2h-4zM13-1h4v2h-4Z"
              fill="var(--story-earth)"
            />
            <path d="M-1-12h2v13h-2Z" fill="var(--story-ink)" />
            <path
              d="M-1.5-9h3v10h-3Z"
              fill="var(--brand-deep-red)"
              transform={`rotate(${clockAngle})`}
            />
            <circle r="2" fill="var(--story-ink)" />
          </g>
        )}
        <DeveloperAndCat
          x={walkX}
          y={walkY}
          step={walking ? Math.floor(progress * 24) % 3 : 1}
          seated={!walking && sceneId !== "departure"}
          badge={Boolean(world.badge)}
        />
        {sceneId === "badge" && world.badge && (
          <g transform={`translate(229 ${Math.round(112 - progress * 7)})`}>
            <path
              d="M-7-8h14v3h3V6H7v3H-7V6h-3V-5h3Z"
              fill="var(--story-lantern)"
            />
            <path
              d="M-1-5h2v4h4v2H1v4h-2V1h-4v-2h4Z"
              fill={blossom[Math.floor(seeded(seed, world.badge.length) * 3)]}
            />
          </g>
        )}
        {sceneId === "departure" &&
          (progress < 0.72 ? (
            <path
              d="M0 0h5v2h2v4H3V4H0Z"
              fill="var(--brand-coral)"
              transform={`translate(${237 - progress * 115} ${20 + progress * 52})`}
            />
          ) : (
            <image
              href="/assets/logos/logo_icon.png"
              x="143"
              y="43"
              width="34"
              height="34"
            />
          ))}
      </g>
    </svg>
  )
}
