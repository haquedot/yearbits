import {
  sampleEnvironmentFrame,
  seeded,
  type EnvironmentFrameInput,
} from "@/features/environment/story-environment"
import type { SeriesPoint } from "@/features/wrapped"

import { CatSprite, DeveloperSprite } from "./cinematic-sprites"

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

export function CinematicLandscape({
  calendar,
  ...input
}: EnvironmentFrameInput & { calendar: SeriesPoint[] }) {
  const { world, sceneId, progress, seed, targetWorld, reducedMotion } = input
  const living = sampleEnvironmentFrame(input)
  const { zoom, centerX, centerY } = living.camera
  const bridgeTotal = targetWorld.bridge
  const isNight = world.sky === "night"
  const seasonColor = `var(--story-${world.season})`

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
        {isNight &&
          Array.from({ length: 26 }, (_, i) => (
            <rect
              key={i}
              x={Math.floor(seeded(seed, i * 5) * 335) - 4}
              y={10 + ((i * 7) % 56)}
              width={1 + (i % 2)}
              height={1 + (i % 2)}
              fill="var(--story-snow)"
              opacity={0.8}
            />
          ))}
        {living.ripples.map(({ x, y, width, opacity }, index) => (
          <rect
            key={index}
            x={x}
            y={y}
            width={width}
            height="1"
            fill="var(--story-snow)"
            opacity={opacity}
          />
        ))}
        {world.season === "winter" && (
          <path
            d="M116 84h9v-3h5v-4h5v-4h6v4h4v4h7v2h4v3h-6v-2h-7v-2h-7v-2h-6v2h-5v3h-9Z"
            fill="var(--story-snow)"
            opacity=".74"
          />
        )}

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
        {living.grass.map(({ x, y, lean }, index) => (
          <path
            key={index}
            d="M-2 0v-3h1v1h1v-4h1v4h1v-2h1v4Z"
            fill={living.foliage.leaf}
            transform={`translate(${x} ${y}) rotate(${lean})`}
          />
        ))}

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
        {living.flowers.map(({ x, y, tilt, growth, accent }, index) => (
          <g
            key={index}
            transform={`translate(${x} ${y}) rotate(${tilt}) scale(${growth})`}
          >
            <path d="M0-4h1v6h-1ZM1 0h2v1H1Z" fill="var(--story-grass)" />
            <path
              d="M-1-5h3v1h1v2H2v1h-3v-1h-1v-2h1Z"
              fill={
                world.season === "winter"
                  ? "var(--story-snow)"
                  : accent === 0
                    ? living.foliage.flower
                    : blossom[accent]
              }
            />
            <rect y="-4" width="1" height="2" fill="var(--story-lantern)" />
          </g>
        ))}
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
                {restored && (
                  <path
                    d="M-11 6h7v1h-7zM-11 4h1v5h-1zM-8 4h1v5h-1zM-5 4h1v5h-1Z"
                    fill="var(--story-wood)"
                  />
                )}
              </g>
            )
          })}
        {living.repositoryIslands.map(({ x, y, size, main }, i) => (
          <CameraIsland
            key={i}
            x={x}
            y={y}
            size={size}
            lit={main}
            branches={main}
          />
        ))}
        {living.weekdayIslands.map(({ x, y, size, main }, i) => (
          <CameraIsland key={i} x={x} y={y} size={size} lit={main} />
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
              transform={`rotate(${living.clockTurn})`}
            />
            <circle r="2" fill="var(--story-ink)" />
          </g>
        )}
        <CatSprite {...living.cat} />
        <DeveloperSprite {...living.actor} />
        {!reducedMotion &&
          living.steam.map(({ x, y, opacity }, index) => (
            <path
              key={index}
              d="M0 0h2v1H0v2h-1V1H0Z"
              transform={`translate(${x} ${y})`}
              fill="var(--story-snow)"
              opacity={opacity}
            />
          ))}
        {!reducedMotion &&
          living.seeds.map(({ x, y, opacity }, index) => (
            <rect
              key={index}
              x={x}
              y={y}
              width="2"
              height="2"
              fill="var(--story-lantern)"
              opacity={opacity}
            />
          ))}
        {!reducedMotion &&
          living.petals.map(({ x, y, angle, opacity }, index) => (
            <path
              key={index}
              d="M0 0h2v1h1v2H1V2H0Z"
              transform={`translate(${x} ${y}) rotate(${angle})`}
              fill={living.foliage.flower}
              opacity={opacity}
            />
          ))}
        {sceneId === "badge" && world.badge && living.badgeParts > 0 && (
          <g transform={`translate(229 ${Math.round(112 - progress * 7)})`}>
            {Array.from(
              { length: 8 - Math.floor(living.badgeParts * 8) },
              (_, index) => (
                <rect
                  key={index}
                  x={Math.cos(index) * (8 + 16 * (1 - living.badgeParts))}
                  y={Math.sin(index) * (8 + 16 * (1 - living.badgeParts))}
                  width="2"
                  height="2"
                  fill="var(--story-lantern)"
                  opacity={0.6}
                />
              )
            )}
            <path
              d="M-7-8h14v3h3V6H7v3H-7V6h-3V-5h3Z"
              fill="var(--story-lantern)"
              opacity={living.badgeParts}
            />
            <path
              d="M-1-5h2v4h4v2H1v4h-2V1h-4v-2h4Z"
              fill={blossom[Math.floor(seeded(seed, world.badge.length) * 3)]}
              opacity={living.badgeParts}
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
