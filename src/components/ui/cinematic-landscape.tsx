import { useId } from "react"
import { sampleEnvironmentFrame, seeded, type EnvironmentFrameInput } from "@/features/environment/story-environment"
import {
  buildSummaryDeck,
  formatStoryFactValue,
  SCENE_META,
  splitSceneFacts,
} from "@/features/story-player/lib/scene-presentation"
import type { StoryFact } from "@/features/story-player/lib/story-manifest"
import type { SeriesPoint } from "@/features/wrapped"
import { formatHour12 } from "@/lib/timezone"
import { alignCalendarWeeks, computeCommitDensityPercent } from "./heatmap"
import { CatSprite, DeveloperSprite } from "./cinematic-sprites"
import { art, StoryImage, Stone, Lantern, Cottage, CameraIsland, WoodenBridge, PixelFlower } from "./cinematic-art"

const blossom = ["var(--brand-coral)", art.rose, art.cream]

export interface CinematicLandscapeProps extends EnvironmentFrameInput {
  calendar: SeriesPoint[]
  animationTimeSeconds?: number
  displayName?: string
  username?: string
  year?: number
  facts?: readonly StoryFact[]
  timezone?: string
}

export function CinematicLandscape({
  calendar,
  animationTimeSeconds,
  displayName,
  username,
  year,
  facts = [],
  timezone,
  ...input
}: CinematicLandscapeProps) {
  const { world, sceneId, progress, seed, targetWorld, reducedMotion } = input
  const living = sampleEnvironmentFrame(input)
  const { zoom, centerX, centerY } = living.camera
  const bridgeTotal = targetWorld.bridge
  const isNight = world.sky === "night"
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const ref = (name: string) => `url(#${id}-${name})`
  const frameTime =
    Number.isFinite(input.frame) && Number.isFinite(input.fps) && input.fps > 0
      ? input.frame / input.fps
      : progress * 5
  const t = reducedMotion ? 0 : (animationTimeSeconds ?? frameTime)
  const skies: Record<string, [string, string]> = {
    morning: ["var(--story-sky-morning-top)", "var(--story-sky-morning-bottom)"],
    day: ["var(--story-sky-day-top)", "var(--story-sky-day-bottom)"],
    sunset: ["var(--story-sky-sunset-top)", "var(--story-sky-sunset-bottom)"],
    night: ["var(--story-sky-night-top)", "var(--story-sky-night-bottom)"],
  }
  const colors = skies[world.sky] ?? skies.day
  const nightFilter = isNight ? ref("night") : undefined
  const landFilter = isNight
    ? ref("night")
    : ["autumn", "fall"].includes(String(world.season))
      ? ref("autumn")
      : world.season === "winter"
        ? ref("winter")
        : undefined
  const leftBank = "M-96 112L-18 111 -4 108 7 109 12 105 27 105 37 103 56 104 61 103 76 105 87 106 95 108 104 111 109 110 115 114 123 115 126 120 134 124 134 127 139 129 140 133 146 137 144 141 140 143 139 148 132 149 128 153 119 155 110 155 102 159 88 162 67 164 49 168 25 170 -96 184Z"
  const rightBank = "M198 129L201 126 205 126 211 121 219 120 225 118 234 117 247 113 257 114 264 111 275 111 289 110 303 111 335 110 416 113 416 200 282 172 268 169 251 163 242 162 229 155 220 152 215 149 208 145 205 139 201 137Z"

  const visibleCalendarCount =
    sceneId === "seasons"
      ? Math.ceil(calendar.length * Math.min(1, progress / 0.75))
      : calendar.length
  const visibleCalendarPoints = calendar.slice(0, visibleCalendarCount)
  const calendarWeeks = alignCalendarWeeks(visibleCalendarPoints)
  const maxCalendarCount = calendar.reduce(
    (max, point) => (typeof point.y === "number" && point.y > max ? point.y : max),
    0
  )

  const hasIdentityOrFacts = Boolean(displayName || username || facts.length > 0)
  const isSummaryScene = sceneId === "finale" || sceneId === "departure"
  const { hero, secondary } = splitSceneFacts({
    id: sceneId,
    title: "",
    narration: "",
    facts: [...facts],
    startFrame: 0,
    durationFrames: 1,
    world,
  })
  const summaryDeck = isSummaryScene ? buildSummaryDeck([...facts]) : null
  const meta = SCENE_META[sceneId]

  const headingFont = "var(--font-yearbits-heading), Outfit, sans-serif"
  const monoFont = "var(--font-yearbits-mono), GeistMono, monospace"
  const pixelFont = "var(--font-yearbits-pixel), Pixelify, sans-serif"

  const summaryCells: { label: string; value: string }[] = []
  if (summaryDeck) {
    if (summaryDeck.headline) {
      summaryCells.push({
        label: summaryDeck.headline.label,
        value: formatStoryFactValue(summaryDeck.headline),
      })
    }
    for (const group of summaryDeck.groups) {
      for (const item of group.items) {
        if (summaryCells.length < 5) {
          summaryCells.push({ label: item.label, value: item.value })
        }
      }
    }
  }

  return (
    <svg
      viewBox="0 0 320 180"
      className="block aspect-video w-full bg-card"
      aria-hidden="true"
      shapeRendering="geometricPrecision"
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
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={colors[0]} />
          <stop offset="1" stopColor={colors[1]} />
        </linearGradient>
        <linearGradient id={`${id}-waterShade`} x1="0" y1="0" x2="0" y2="1">
          <stop
            stopColor={isNight ? "var(--story-water-shade-night-top)" : "var(--story-water-shade-top)"}
            stopOpacity=".12"
          />
          <stop
            offset="1"
            stopColor={isNight ? "var(--story-water-shade-night-bottom)" : "var(--story-water-shade-bottom)"}
            stopOpacity=".32"
          />
        </linearGradient>
        <linearGradient id={`${id}-bankShade`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--story-bank-shade-top)" stopOpacity=".17" />
          <stop offset="1" stopColor="var(--story-bank-shade-bottom)" stopOpacity=".35" />
        </linearGradient>

        <clipPath id={`${id}-banks`}>
          <path d={leftBank} />
          <path d={rightBank} />
        </clipPath>
        <clipPath id={`${id}-river`}>
          <path d="M-96 101H416V250H-96Z" />
        </clipPath>
        <filter id={`${id}-night`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values=".44 .06 .06 0 .02  .03 .51 .08 0 .035  .04 .10 .66 0 .08  0 0 0 1 0" />
        </filter>
        <filter id={`${id}-autumn`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values=".92 .23 .04 0 .04  .13 .68 .04 0 .01  .02 .06 .50 0 .01  0 0 0 1 0" />
        </filter>
        <filter id={`${id}-winter`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values=".25" />
          <feComponentTransfer>
            <feFuncR type="linear" slope=".7" intercept=".23" />
            <feFuncG type="linear" slope=".75" intercept=".22" />
            <feFuncB type="linear" slope=".9" intercept=".18" />
          </feComponentTransfer>
        </filter>
      </defs>
      <rect width="320" height="180" fill={ref("sky")} />
      <g transform={`translate(160 90) scale(${zoom}) translate(${-centerX} ${-centerY})`}>
        <rect x="-200" y="-150" width="720" height="300" fill={ref("sky")} />
        <g opacity={isNight ? 0.95 : 0.9}>
          {isNight ? (
            <g>
              <g transform="translate(-20 0)">
                <path
                  d="M194.83 36.88A12 12 0 1 1 183.55 18.09A11 11 0 0 0 194.83 36.88Z"
                  fill="var(--story-moon)"
                />
              </g>
              {Array.from({ length: 40 }, (_, i) => (
                <rect
                  key={i}
                  x={-30 + seeded(seed, i * 7 + 930) * 390}
                  y={-4 + seeded(seed, i * 7 + 931) * 67}
                  width={i % 5 === 0 ? 1.3 : 0.65}
                  height={i % 5 === 0 ? 1.3 : 0.65}
                  fill="var(--story-star)"
                  opacity={0.3 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.25 + i))}
                />
              ))}
            </g>
          ) : (
            <g>
              {[27, 22, 17].map((r, i) => (
                <circle key={r} cx="181" cy="69" r={r} fill="var(--story-sun-glow)" opacity={0.09 + i * 0.045} />
              ))}
              <circle cx="181" cy="69" r="12" fill="var(--story-sun-core)" />
            </g>
          )}
        </g>
        {!isNight && (
          <g fill="var(--story-cloud-tint)" opacity=".7">
            {[
              { x: 11, y: 34, s: 0.8 },
              { x: 218, y: 39, s: 1.1 },
              { x: 117, y: 17, s: 0.55 },
            ].map((c, i) => (
              <g key={i} transform={`translate(${c.x + Math.sin(t * 0.09 + i) * 7} ${c.y}) scale(${c.s})`}>
                <StoryImage name="cloud" x={-22} y={-8} width={44} height={16} />
              </g>
            ))}
          </g>
        )}
        <g filter={nightFilter}>
          <rect x="-96" y="101" width="512" height="150" fill={art.water} />
          <StoryImage name="water-field" x={-96} y={101} width={512} height={150} />
          <StoryImage name="distant-landscape" x={-60} y={48} width={440} height={80.3} />
        </g>
        <rect x="-96" y="105" width="512" height="145" fill={ref("waterShade")} />
        <g clipPath={ref("river")}>
          {living.ripples.map(({ x, y, width, opacity }, i) => (
            <g key={i} opacity={opacity * 0.62}>
              <rect
                x={x}
                y={y}
                width={width}
                height={0.55}
                fill={isNight ? "var(--story-ripple-night)" : "var(--story-ripple-light)"}
              />
              <rect
                x={x + width * 0.16}
                y={y + 0.7}
                width={width * 0.55}
                height={0.4}
                fill={isNight ? "var(--story-ripple-night-shade)" : "var(--story-ripple-shade)"}
              />
            </g>
          ))}
          {Array.from({ length: 22 }, (_, i) => {
            const y = 111 + seeded(seed, 690 + i * 2) * 63
            const x = -30 + seeded(seed, 691 + i * 2) * 380 + Math.sin(t * 0.8 + i) * 3
            const width = 4 + seeded(seed, 900 + i) * 13
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={width}
                height=".45"
                fill={isNight ? "var(--story-glint-night)" : "var(--story-glint-day)"}
                opacity={0.14 + 0.21 * (0.5 + 0.5 * Math.sin(t * 1.3 + i))}
              />
            )
          })}
        </g>
        <g filter={landFilter}>
          <path d={leftBank} fill={art.earth} stroke={art.rock} strokeWidth="1.2" transform="translate(0 2.2)" />
          <path d={rightBank} fill={art.earth} stroke={art.rock} strokeWidth="1.2" transform="translate(0 2.2)" />
          <g clipPath={ref("banks")}>
            <StoryImage name="grass-field" x={-96} y={101} width={512} height={150} />
          </g>
          {[leftBank, rightBank].map((d, i) => (
            <path key={i} d={d} fill={ref("bankShade")} />
          ))}
          <g clipPath={ref("banks")}>
            <path
              d="M-28 143Q35 131 76 138T137 133M203 139Q240 139 269 124T360 125"
              fill="none"
              stroke="var(--story-trail-base)"
              strokeWidth="6"
              opacity=".68"
            />
            <path
              d="M-28 142Q35 130 76 137T137 132M203 138Q240 138 269 123T360 124"
              fill="none"
              stroke="var(--story-trail-highlight)"
              strokeWidth="2.7"
              opacity=".65"
            />
            {Array.from({ length: 40 }, (_, i) => {
              const x = -15 + seeded(seed, i * 3 + 481) * 350
              const y = 111 + seeded(seed, i * 3 + 482) * 63
              return <Stone key={i} x={x} y={y} scale={0.18 + seeded(seed, i * 3 + 483) * 0.46} />
            })}
          </g>
          <StoryImage name="sakura" x={241} y={13} width={99} height={112.3} />
          <StoryImage name="corner-branch" x={-16} y={-16} width={93} height={57.7} />
          <StoryImage name="garden" x={-28} y={145} width={133} height={49.1} />
          <g transform="translate(339 0) scale(-1 1)">
            <StoryImage name="garden" x={-9} y={144} width={100} height={36.9} />
          </g>
        </g>
        {isNight && <Lantern x={282} y={130} phase={t} />}
        {!isNight && (
          <g fill="none" stroke="var(--story-bird)" strokeWidth=".85" strokeLinecap="square">
            {Array.from({ length: 3 }, (_, i) => {
              const x = -28 + (76 + t * 8 - i * 9) % 374
              const y = 56 + i * 2
              const stroke = Math.sin(t * 9 + i * 1.4)
              const tipY = -1.2 - stroke * 2.05
              const elbowY = -0.62 - stroke * 0.92
              return (
                <g key={i} transform={`translate(${x} ${y})`} data-story-bird="">
                  <path d="M-.65 0 0 .25 .75-.15" />
                  <path d={`M-.35 0-1.6 ${elbowY}-3.45 ${tipY}M.35 0 1.65 ${elbowY} 3.55 ${tipY + 0.2}`} />
                </g>
              )
            })}
          </g>
        )}
        {living.grass.map(({ x, y, lean }, index) => (
          <path
            key={index}
            d="M-2.3 0l.1-3.1 1.3 1.5.5-3.9 1 3.8 1.8-2.6-.6 4.2Z"
            fill={living.foliage.leaf}
            transform={`translate(${x} ${y}) rotate(${reducedMotion ? 0 : lean})`}
          />
        ))}

        {world.calendar &&
          calendarWeeks.map((week, weekIdx) =>
            week.map((point, rowIdx) => {
              if (!point) return null
              const isUnknown = point.y === null && point.level !== "future"
              const isFuture = point.level === "future"
              const count = typeof point.y === "number" ? point.y : 0
              const density =
                !isUnknown && !isFuture && count > 0
                  ? computeCommitDensityPercent(count, maxCalendarCount) / 100
                  : 0
              return (
                <g key={point.x}>
                  <rect
                    x={14 + weekIdx * 2}
                    y={108 + rowIdx * 2}
                    width="1.65"
                    height="1.65"
                    fill={
                      isFuture
                        ? "var(--heatmap-future)"
                        : isUnknown
                          ? "var(--heatmap-unknown)"
                          : "var(--heatmap-0)"
                    }
                  />
                  {density > 0 && (
                    <rect
                      x={14 + weekIdx * 2}
                      y={108 + rowIdx * 2}
                      width="1.65"
                      height="1.65"
                      fill="var(--brand-deep-red)"
                      fillOpacity={density}
                    />
                  )}
                </g>
              )
            })
          )}

        {living.flowers.map(({ x, y, tilt, growth, accent }, index) => (
          <g key={index} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${growth})`}>
            <PixelFlower
              color={
                world.season === "winter"
                  ? art.cream
                  : accent === 0
                    ? living.foliage.flower
                    : (blossom[accent] ?? blossom[0])
              }
            />
          </g>
        ))}
        {Array.from({ length: world.stones }, (_, i) => (
          <Stone
            key={i}
            x={42 + i * 2.8}
            y={145 - Math.floor(i / 5) + (i % 4 === 0 ? 1 : 0)}
            scale={0.55}
            lit={i >= world.litFrom && i < world.litTo}
          />
        ))}
        {world.stones > 0 && world.litTo > 0 && (
          <Lantern x={42 + Math.min(world.litTo - 1, world.stones - 1) * 2.8} y={132} phase={t} />
        )}
        <WoodenBridge built={world.bridge} total={Math.max(world.bridge, bridgeTotal)} />
        {world.village &&
          Array.from({ length: 4 }, (_, i) => (
            <Cottage key={i} x={219 + i * 22} y={128 - (i % 2) * 7} restored={i < world.repairs} scale={0.88} />
          ))}
        {living.repositoryIslands.map(({ x, y, size, main }, i) => (
          <CameraIsland
            key={i}
            x={x}
            y={y}
            size={size}
            lit={main}
            branches={main}
            project
            phase={t * 0.4}
          />
        ))}
        {living.weekdayIslands.map(({ x, y, size, main }, i) => (
          <CameraIsland key={i} x={x} y={y} size={size} lit={main} phase={t * 0.4} />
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
            <g transform="translate(0 30)">
              <rect
                x="-30"
                y="-5.5"
                width="60"
                height="11"
                rx="5.5"
                fill="var(--card)"
                fillOpacity="0.94"
                stroke="var(--border)"
                strokeWidth="0.6"
              />
              <text
                x="0"
                y="1.8"
                textAnchor="middle"
                fill="var(--foreground)"
                fontSize="5.4"
                fontWeight="800"
                fontFamily={headingFont}
              >
                {`${formatHour12(world.clockHour)}${timezone ? ` ${timezone.split("/").pop()?.replace(/_/g, " ")}` : ""}`}
              </text>
            </g>
          </g>
        )}
        <g opacity={isNight ? 0.92 : 1}>
          <CatSprite {...living.cat} animationTimeSeconds={t} reducedMotion={reducedMotion} />
          <DeveloperSprite {...living.actor} animationTimeSeconds={t} reducedMotion={reducedMotion} />
        </g>
        {!reducedMotion &&
          living.steam.map(({ x, y, opacity }, index) => (
            <path
              key={index}
              d="M0 1Q-1.3 -.3 .1-1.6T.15-4"
              transform={`translate(${x} ${y})`}
              fill="none"
              stroke={isNight ? "var(--story-steam-night)" : "var(--story-steam-day)"}
              strokeWidth=".85"
              strokeLinecap="square"
              opacity={opacity * 0.8}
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
              d="M0 1H1V0H3V1H4V2H3V3H1V2H0Z"
              transform={`translate(${x} ${y}) rotate(${angle})`}
              fill={living.foliage.flower}
              opacity={opacity * 0.86}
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
              d="M-7-9h14v3h3V6H7v3H-7V6h-3V-6h3Z"
              stroke={art.woodDark}
              strokeWidth=".75"
              fill="var(--story-lantern)"
              opacity={living.badgeParts}
            />
            <path
              d="M-1-5h2v4h4v2H1v4h-2V1h-4v-2h4Z"
              fill={art.red}
              opacity={living.badgeParts}
            />
          </g>
        )}
        {sceneId === "departure" &&
          (progress < 0.72 ? (
            <path
              d="M0 0h5v2h2v4H3V4H0Z"
              fill="var(--brand-coral)"
              transform={`translate(${237 - progress * 115} ${28 + progress * 50})`}
            />
          ) : (
            <image
              href="/assets/logos/logo_icon.png"
              x="144"
              y="58"
              width="32"
              height="32"
            />
          ))}
      </g>

      {/* Screen-space storybook HUD inside the SVG landscape (never obscured by camera pan) */}
      {hasIdentityOrFacts && isSummaryScene && summaryDeck && (
        <g>
          <rect
            x="10"
            y="6"
            width="300"
            height={summaryCells.length > 0 ? "44" : "22"}
            rx="5"
            fill="var(--card)"
            fillOpacity={isNight ? "0.9" : "0.94"}
            stroke="var(--border)"
            strokeWidth="0.7"
          />
          <rect x="14" y="10" width="2.4" height="10" rx="1.2" fill="var(--brand-deep-red)" />
          <text
            x="19.5"
            y="14.5"
            fill="var(--foreground)"
            fontSize="6.4"
            fontWeight="800"
            fontFamily={headingFont}
          >
            {displayName || username || meta.chapter}
          </text>
          <text
            x="19.5"
            y="19.8"
            fill="var(--muted-foreground)"
            fontSize="4.2"
            fontFamily={monoFont}
          >
            {`${username ? `@${username}` : ""}${year ? ` · ${year}` : ""}${timezone ? ` · ${timezone}` : ""}`.replace(/^ · /, "")}
          </text>
          {summaryDeck.personality && (
            <text
              x="303"
              y="16.2"
              textAnchor="end"
              fill="var(--primary)"
              fontSize="6.2"
              fontWeight="700"
              fontFamily={pixelFont}
            >
              {String(summaryDeck.personality.value)}
            </text>
          )}
          {summaryCells.length > 0 && (
            <>
              <line
                x1="15"
                y1="23.5"
                x2="305"
                y2="23.5"
                stroke="var(--border)"
                strokeWidth="0.45"
              />
              {summaryCells.map((cell, index) => {
                const slotWidth = 286 / summaryCells.length
                const cx = 17 + slotWidth * index + slotWidth / 2
                return (
                  <g key={cell.label}>
                    {index > 0 && (
                      <line
                        x1={17 + slotWidth * index}
                        y1="26"
                        x2={17 + slotWidth * index}
                        y2="46.5"
                        stroke="var(--border)"
                        strokeWidth="0.4"
                      />
                    )}
                    <text
                      x={cx}
                      y="32"
                      textAnchor="middle"
                      fill="var(--muted-foreground)"
                      fontSize="3.8"
                      fontWeight="600"
                      fontFamily={monoFont}
                    >
                      {cell.label.toUpperCase()}
                    </text>
                    <text
                      x={cx}
                      y="41.5"
                      textAnchor="middle"
                      fill={index === 0 ? "var(--primary)" : "var(--foreground)"}
                      fontSize={cell.value.length > 14 ? "5.2" : "7"}
                      fontWeight="800"
                      fontFamily={headingFont}
                    >
                      {cell.value}
                    </text>
                  </g>
                )
              })}
            </>
          )}
        </g>
      )}

      {hasIdentityOrFacts && !isSummaryScene && (() => {
        const nameText = displayName || (username ? `@${username}` : "")
        const metaText = `${username ? `@${username}` : ""}${year ? ` · ${year}` : ""}`.replace(/^ · /, "")
        const leftWidth = Math.min(164, Math.max(106, Math.max(nameText.length * 3.5, metaText.length * 2.6) + 18))
        const heroTitle = hero ? hero.label.toUpperCase() : ""
        const heroValue = hero ? formatStoryFactValue(hero) : ""
        const secondaryText = secondary
          .slice(0, 2)
          .map((item) => `${item.label.split(" ")[0]}: ${formatStoryFactValue(item)}`)
          .join(" · ")
        const rightWidth = hero
          ? Math.min(
              140,
              Math.max(
                104,
                Math.max(heroTitle.length * 2.55, heroValue.length * 4.8, secondaryText.length * 2.3) + 14
              )
            )
          : 0
        const rightX = 312 - rightWidth

        return (
          <g>
            {(displayName || username) && (
              <g>
                <rect
                  x="8"
                  y="7"
                  width={leftWidth}
                  height="20"
                  rx="4.5"
                  fill="var(--card)"
                  fillOpacity={isNight ? "0.9" : "0.94"}
                  stroke="var(--border)"
                  strokeWidth="0.65"
                />
                <rect x="11.5" y="10.5" width="2.2" height="13" rx="1.1" fill="var(--brand-deep-red)" />
                <text
                  x="16.5"
                  y="15.8"
                  fill="var(--foreground)"
                  fontSize={nameText.length > 30 ? "4.7" : "5.8"}
                  fontWeight="800"
                  fontFamily={headingFont}
                >
                  {nameText}
                </text>
                <text
                  x="16.5"
                  y="22.8"
                  fill="var(--muted-foreground)"
                  fontSize="4.1"
                  fontFamily={monoFont}
                >
                  {metaText}
                </text>
              </g>
            )}
            {hero && (
              <g>
                <rect
                  x={rightX}
                  y="7"
                  width={rightWidth}
                  height={secondary.length > 0 ? "27" : "21"}
                  rx="4.5"
                  fill="var(--card)"
                  fillOpacity={isNight ? "0.9" : "0.94"}
                  stroke="var(--border)"
                  strokeWidth="0.65"
                />
                <text
                  x="306"
                  y="13.5"
                  textAnchor="end"
                  fill="var(--primary)"
                  fontSize="3.8"
                  fontWeight="700"
                  fontFamily={monoFont}
                >
                  {heroTitle}
                </text>
                <text
                  x="306"
                  y="23"
                  textAnchor="end"
                  fill="var(--foreground)"
                  fontSize={heroValue.length > 14 ? "6" : "8.4"}
                  fontWeight="800"
                  fontFamily={sceneId === "badge" ? pixelFont : headingFont}
                >
                  {heroValue}
                </text>
                {secondary.length > 0 && (
                  <text
                    x="306"
                    y="30.2"
                    textAnchor="end"
                    fill="var(--muted-foreground)"
                    fontSize="3.9"
                    fontFamily={monoFont}
                  >
                    {secondaryText}
                  </text>
                )}
              </g>
            )}
          </g>
        )
      })()}
    </svg>
  )
}
