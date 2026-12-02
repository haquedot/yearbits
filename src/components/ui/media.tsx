"use client"

import * as React from "react"
import Image from "next/image"

import { cn } from "@/lib/utils"

export interface BrandLogoProps {
  size?: number
  className?: string
  priority?: boolean
}

export function BrandLogo({
  size = 28,
  className,
  priority = false,
}: BrandLogoProps) {
  return (
    <Image
      src="/assets/logos/logo_icon.png"
      alt="Yearbits mark"
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0 object-contain", className)}
    />
  )
}

interface LivingParticle {
  id: number
  kind: "petal" | "pollen" | "ripple"
  x: number
  y: number
  dx: number
  dy: number
  scale: number
}

function useLivingInteractions() {
  const [particles, setParticles] = React.useState<LivingParticle[]>([])
  const [touchedId, setTouchedId] = React.useState<string | null>(null)
  const nextIdRef = React.useRef(1)
  const lastTreeSpawnRef = React.useRef(0)

  const spawn = React.useCallback(
    (
      kind: LivingParticle["kind"],
      x: number,
      y: number,
      count: number = 1
    ) => {
      const created: LivingParticle[] = []
      for (let i = 0; i < count; i += 1) {
        const id = nextIdRef.current++
        const spread = (i - (count - 1) / 2) * 26
        const dx =
          kind === "petal"
            ? -36 + spread - Math.random() * 28
            : kind === "pollen"
              ? spread + (Math.random() - 0.5) * 24
              : 0
        const dy =
          kind === "petal"
            ? 85 + Math.random() * 65
            : kind === "pollen"
              ? -24 - Math.random() * 26
              : 0
        created.push({
          id,
          kind,
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          dx,
          dy,
          scale: 0.8 + Math.random() * 0.45,
        })
      }

      setParticles((prev) => [...prev.slice(-16), ...created])

      const ids = new Set(created.map((c) => c.id))
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((item) => !ids.has(item.id)))
      }, 1700)
    },
    []
  )

  const touchElement = React.useCallback((id: string) => {
    setTouchedId(id)
    window.setTimeout(() => {
      setTouchedId((curr) => (curr === id ? null : curr))
    }, 760)
  }, [])

  const triggerTree = React.useCallback(
    (x: number, y: number, force = false) => {
      const now = Date.now()
      if (!force && now - lastTreeSpawnRef.current < 220) {
        return
      }
      lastTreeSpawnRef.current = now
      touchElement("tree")
      spawn("petal", x, y, 3)
    },
    [spawn, touchElement]
  )

  return {
    particles,
    touchedId,
    touchElement,
    spawn,
    triggerTree,
  }
}

function LivingParticlesLayer({ particles }: { particles: LivingParticle[] }) {
  return (
    <g aria-hidden="true">
      {particles.map((p) => {
        if (p.kind === "petal") {
          return (
            <g
              key={p.id}
              transform={`translate(${p.x} ${p.y}) scale(${p.scale})`}
            >
              <g
                className="yb-petal-burst"
                style={
                  {
                    "--yb-dx": `${p.dx}px`,
                    "--yb-dy": `${p.dy}px`,
                  } as React.CSSProperties
                }
              >
                <path
                  d="M-4 -2h7v-3h4v4h3v4H4v3H-4v-3h-3v-3h3z"
                  className="yb-fill-blossom-deep"
                />
                <path
                  d="M-3 -2h6v-2h3v3H2v2h-5z"
                  className="yb-fill-blossom-soft"
                />
              </g>
            </g>
          )
        }

        if (p.kind === "pollen") {
          return (
            <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
              <rect
                x="-3"
                y="-3"
                width="6"
                height="6"
                rx="1"
                className="yb-pollen-spark yb-fill-flower-core"
                style={
                  {
                    "--yb-dx": `${p.dx}px`,
                    "--yb-dy": `${p.dy}px`,
                  } as React.CSSProperties
                }
              />
            </g>
          )
        }

        return (
          <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
            <ellipse
              cx="0"
              cy="0"
              rx="22"
              ry="6"
              fill="transparent"
              strokeWidth="2.5"
              className="yb-ripple-ring yb-stroke-water"
            />
          </g>
        )
      })}
    </g>
  )
}

interface Spot {
  id: string
  x: number
  y: number
  delay: string
  scale?: number
}

const DESKTOP_GRASS_SPOTS: Spot[] = [
  { id: "g-1", x: 52, y: 912, delay: "0s", scale: 1.15 },
  { id: "g-2", x: 148, y: 922, delay: "-0.7s", scale: 1.05 },
  { id: "g-3", x: 256, y: 918, delay: "-1.5s", scale: 1.15 },
  { id: "g-4", x: 356, y: 925, delay: "-2.2s", scale: 1.0 },
  { id: "g-5", x: 512, y: 928, delay: "-0.9s", scale: 1.05 },
  { id: "g-6", x: 684, y: 926, delay: "-1.8s", scale: 1.1 },
  { id: "g-7", x: 848, y: 924, delay: "-2.7s", scale: 1.05 },
  { id: "g-8", x: 988, y: 915, delay: "-0.4s", scale: 1.15 },
  { id: "g-9", x: 1142, y: 910, delay: "-1.9s", scale: 1.05 },
  { id: "g-10", x: 1324, y: 924, delay: "-3.1s", scale: 1.1 },
  { id: "g-11", x: 1476, y: 918, delay: "-1.2s", scale: 1.15 },
  { id: "g-12", x: 1612, y: 900, delay: "-2.5s", scale: 1.15 },
]

const DESKTOP_FLOWER_SPOTS: Spot[] = [
  { id: "f-1", x: 92, y: 878, delay: "-0.4s", scale: 1.2 },
  { id: "f-2", x: 186, y: 904, delay: "-1.7s", scale: 1.1 },
  { id: "f-3", x: 432, y: 916, delay: "-2.4s", scale: 1.0 },
  { id: "f-4", x: 610, y: 914, delay: "-0.9s", scale: 1.1 },
  { id: "f-5", x: 1362, y: 910, delay: "-2.1s", scale: 1.15 },
  { id: "f-6", x: 1492, y: 894, delay: "-1.2s", scale: 1.2 },
  { id: "f-7", x: 1590, y: 882, delay: "-2.9s", scale: 1.1 },
]

const MOBILE_GRASS_SPOTS: Spot[] = [
  { id: "mg-1", x: 44, y: 1632, delay: "0s", scale: 1.2 },
  { id: "mg-2", x: 136, y: 1644, delay: "-0.8s", scale: 1.1 },
  { id: "mg-3", x: 242, y: 1648, delay: "-1.6s", scale: 1.15 },
  { id: "mg-4", x: 368, y: 1645, delay: "-2.4s", scale: 1.1 },
  { id: "mg-5", x: 498, y: 1648, delay: "-0.5s", scale: 1.15 },
  { id: "mg-6", x: 628, y: 1638, delay: "-1.9s", scale: 1.1 },
  { id: "mg-7", x: 752, y: 1626, delay: "-2.8s", scale: 1.15 },
  { id: "mg-8", x: 878, y: 1596, delay: "-1.1s", scale: 1.2 },
]

const MOBILE_FLOWER_SPOTS: Spot[] = [
  { id: "mf-1", x: 66, y: 1612, delay: "-0.4s", scale: 1.2 },
  { id: "mf-2", x: 172, y: 1624, delay: "-1.8s", scale: 1.1 },
  { id: "mf-3", x: 328, y: 1632, delay: "-2.6s", scale: 1.1 },
  { id: "mf-4", x: 664, y: 1622, delay: "-1.0s", scale: 1.15 },
  { id: "mf-5", x: 846, y: 1584, delay: "-2.2s", scale: 1.2 },
]

const MODAL_BG_GRASS_SPOTS: Spot[] = [
  { id: "mbg-1", x: 36, y: 796, delay: "0s", scale: 1.0 },
  { id: "mbg-2", x: 108, y: 806, delay: "-1.2s", scale: 1.0 },
  { id: "mbg-3", x: 180, y: 808, delay: "-2.4s", scale: 0.95 },
  { id: "mbg-4", x: 768, y: 808, delay: "-0.7s", scale: 1.0 },
  { id: "mbg-5", x: 850, y: 802, delay: "-1.9s", scale: 1.05 },
  { id: "mbg-6", x: 928, y: 792, delay: "-2.8s", scale: 1.0 },
]

const MODAL_BG_FLOWER_SPOTS: Spot[] = [
  { id: "mbf-1", x: 56, y: 782, delay: "-0.4s", scale: 1.0 },
  { id: "mbf-2", x: 146, y: 796, delay: "-1.8s", scale: 0.95 },
  { id: "mbf-3", x: 794, y: 794, delay: "-1.1s", scale: 1.0 },
  { id: "mbf-4", x: 904, y: 778, delay: "-2.5s", scale: 1.0 },
]

function InteractiveGrassTuft({
  spot,
  touched,
  onInteract,
}: {
  spot: Spot
  touched: boolean
  onInteract: (id: string, x: number, y: number) => void
}) {
  const scale = spot.scale ?? 1
  return (
    <g
      data-living="grass"
      data-touched={touched ? "true" : undefined}
      transform={`translate(${spot.x} ${spot.y}) scale(${scale})`}
      className="yb-living-grass"
      onPointerEnter={() => onInteract(spot.id, spot.x, spot.y - 18)}
      onPointerDown={() => onInteract(spot.id, spot.x, spot.y - 18)}
    >
      <circle cx="8" cy="-14" r="28" fill="transparent" />
      <path
        className="yb-living-grass-blades yb-fill-grass"
        style={{ animationDelay: spot.delay }}
        opacity={0.78}
        d="M0 0v-11h-3v-8h-4v-7h4v6h4v9h3v-17h3v-7h4v7H8v15h4v-9h4v-6h4v8h-5v9h-5V0z"
      />
    </g>
  )
}

function InteractiveFlower({
  spot,
  touched,
  onInteract,
}: {
  spot: Spot
  touched: boolean
  onInteract: (id: string, x: number, y: number) => void
}) {
  const scale = spot.scale ?? 1
  return (
    <g
      data-living="flower"
      data-touched={touched ? "true" : undefined}
      transform={`translate(${spot.x} ${spot.y}) scale(${scale})`}
      className="yb-living-flower"
      onPointerEnter={() => onInteract(spot.id, spot.x, spot.y - 16)}
      onPointerDown={() => onInteract(spot.id, spot.x, spot.y - 16)}
    >
      <circle cx="0" cy="-12" r="24" fill="transparent" />
      <g
        className="yb-living-flower-head"
        style={{ animationDelay: spot.delay }}
      >
        <path d="M-1 0v-14h2V0z" className="yb-fill-grass-deep" />
        <path
          d="M-6 -14h4v-3h4v3h4v4h-4v3h-4v-3h-4z"
          className="yb-fill-flower-petal"
        />
        <rect
          x="-2"
          y="-14"
          width="4"
          height="4"
          className="yb-fill-flower-core"
        />
      </g>
    </g>
  )
}

export interface HeroSceneMediaProps {
  className?: string
  priority?: boolean
  interactive?: boolean
}

/**
 * Renders the animated SVG hero landscapes (desktop hero_bg.svg and mobile yearbits-mobile-living-world.svg)
 * with optional interactive hover/touch overlays for grass, wildflowers, cherry blossom tree, water, and coffee.
 */
export function HeroSceneMedia({
  className,
  priority = true,
  interactive = false,
}: HeroSceneMediaProps) {
  const { particles, touchedId, touchElement, spawn, triggerTree } =
    useLivingInteractions()

  const handleGrassOrFlower = React.useCallback(
    (id: string, x: number, y: number) => {
      touchElement(id)
      spawn("pollen", x, y, 2)
    },
    [spawn, touchElement]
  )

  return (
    <>
      <Image
        src="/assets/home/yearbits-mobile-living-world.svg"
        alt="Yearbits mobile living pixel-art developer landscape"
        fill
        unoptimized
        priority={priority}
        sizes="100vw"
        className={cn(
          "block object-cover object-bottom select-none md:hidden",
          className
        )}
      />
      <Image
        src="/assets/home/hero_bg.svg"
        alt="Yearbits illustrated pixel-art developer landscape"
        fill
        unoptimized
        priority={priority}
        sizes="100vw"
        className={cn(
          "hidden object-cover object-bottom-right select-none md:block",
          className
        )}
      />

      {interactive ? (
        <>
          {/* Mobile interactive overlay (941x1672 aligned to object-cover object-bottom) */}
          <svg
            viewBox="0 0 941 1672"
            preserveAspectRatio="xMidYMax slice"
            aria-hidden="true"
            className="absolute inset-0 z-[1] block size-full select-none md:hidden"
          >
            {/* Blossom tree canopy hover/touch zone */}
            <g
              data-living="tree"
              data-touched={touchedId === "tree" ? "true" : undefined}
              className="yb-living-tree"
              onPointerEnter={() => triggerTree(720, 885, true)}
              onPointerDown={() => triggerTree(720, 885, true)}
            >
              <ellipse cx="730" cy="850" rx="220" ry="180" fill="transparent" />
              <g className="yb-living-tree-blossoms">
                <rect
                  x="620"
                  y="810"
                  width="12"
                  height="8"
                  className="yb-fill-blossom-soft"
                  opacity={0.45}
                />
                <rect
                  x="760"
                  y="845"
                  width="14"
                  height="8"
                  className="yb-fill-blossom-deep"
                  opacity={0.4}
                />
              </g>
            </g>

            {/* Water ripple hover/touch zone */}
            <rect
              data-living="water"
              x="60"
              y="1330"
              width="430"
              height="130"
              fill="transparent"
              className="yb-living-water"
              onPointerEnter={() => spawn("ripple", 280, 1405, 1)}
              onPointerDown={() => spawn("ripple", 280, 1405, 1)}
            />

            {MOBILE_GRASS_SPOTS.map((spot) => (
              <InteractiveGrassTuft
                key={spot.id}
                spot={spot}
                touched={touchedId === spot.id}
                onInteract={handleGrassOrFlower}
              />
            ))}

            {MOBILE_FLOWER_SPOTS.map((spot) => (
              <InteractiveFlower
                key={spot.id}
                spot={spot}
                touched={touchedId === spot.id}
                onInteract={handleGrassOrFlower}
              />
            ))}

            <LivingParticlesLayer particles={particles} />
          </svg>

          {/* Desktop interactive overlay (1672x941 aligned to object-cover object-bottom-right) */}
          <svg
            viewBox="0 0 1672 941"
            preserveAspectRatio="xMaxYMax slice"
            aria-hidden="true"
            className="absolute inset-0 z-[1] hidden size-full select-none md:block"
          >
            {/* Top-left hanging vine leaves hover/touch zone */}
            <g
              data-living="grass"
              data-touched={touchedId === "top-leaves" ? "true" : undefined}
              className="yb-living-grass"
              onPointerEnter={() => handleGrassOrFlower("top-leaves", 72, 110)}
              onPointerDown={() => handleGrassOrFlower("top-leaves", 72, 110)}
            >
              <circle cx="65" cy="85" r="95" fill="transparent" />
            </g>

            {/* Cherry blossom tree canopy hover/touch zone */}
            <g
              data-living="tree"
              data-touched={touchedId === "tree" ? "true" : undefined}
              className="yb-living-tree"
              onPointerEnter={(e) => {
                const svg = e.currentTarget.ownerSVGElement
                if (!svg) return
                const rect = svg.getBoundingClientRect()
                const relX =
                  1150 + ((e.clientX - rect.left) / rect.width) * 520
                triggerTree(Math.min(1620, Math.max(1180, relX)), 250, true)
              }}
              onPointerMove={() => triggerTree(1390, 260, false)}
              onPointerDown={() => triggerTree(1390, 250, true)}
            >
              <ellipse cx="1430" cy="210" rx="310" ry="210" fill="transparent" />
              <g className="yb-living-tree-blossoms">
                <rect
                  x="1300"
                  y="165"
                  width="14"
                  height="8"
                  className="yb-fill-blossom-soft"
                  opacity={0.45}
                />
                <rect
                  x="1450"
                  y="140"
                  width="14"
                  height="8"
                  className="yb-fill-blossom-deep"
                  opacity={0.38}
                />
                <rect
                  x="1540"
                  y="215"
                  width="12"
                  height="8"
                  className="yb-fill-blossom-soft"
                  opacity={0.42}
                />
              </g>
            </g>

            {/* Lake ripple hover/touch zone */}
            <rect
              data-living="water"
              x="200"
              y="785"
              width="790"
              height="90"
              fill="transparent"
              className="yb-living-water"
              onPointerEnter={() => spawn("ripple", 620, 828, 1)}
              onPointerDown={() => spawn("ripple", 620, 828, 1)}
            />

            {/* Coffee mug steam hover/touch zone */}
            <circle
              data-living="coffee"
              cx="1049"
              cy="772"
              r="34"
              fill="transparent"
              className="yb-living-coffee"
              onPointerEnter={() => spawn("pollen", 1049, 738, 2)}
              onPointerDown={() => spawn("pollen", 1049, 738, 2)}
            />

            {DESKTOP_GRASS_SPOTS.map((spot) => (
              <InteractiveGrassTuft
                key={spot.id}
                spot={spot}
                touched={touchedId === spot.id}
                onInteract={handleGrassOrFlower}
              />
            ))}

            {DESKTOP_FLOWER_SPOTS.map((spot) => (
              <InteractiveFlower
                key={spot.id}
                spot={spot}
                touched={touchedId === spot.id}
                onInteract={handleGrassOrFlower}
              />
            ))}

            <LivingParticlesLayer particles={particles} />
          </svg>
        </>
      ) : null}
    </>
  )
}

export interface ModalMediaProps {
  className?: string
  priority?: boolean
  interactive?: boolean
}

/**
 * Renders the full 970x816 animated modal canvas artwork (cherry blossom sky, hills, lake,
 * and corner wildflowers) for centered loading and result modals, with interactive hover/touch overlays.
 */
export function ModalBackgroundMedia({
  className,
  priority = false,
  interactive = true,
}: ModalMediaProps) {
  const { particles, touchedId, touchElement, spawn, triggerTree } =
    useLivingInteractions()

  const handleGrassOrFlower = React.useCallback(
    (id: string, x: number, y: number) => {
      touchElement(id)
      spawn("pollen", x, y, 2)
    },
    [spawn, touchElement]
  )

  return (
    <>
      <Image
        src="/assets/home/yearbits-modal-background.svg"
        alt=""
        aria-hidden="true"
        fill
        unoptimized
        priority={priority}
        sizes="(max-width: 1024px) 100vw, 970px"
        className={cn("object-cover object-center select-none", className)}
      />

      {interactive ? (
        <svg
          viewBox="0 0 970 816"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] size-full select-none"
        >
          {/* Top-right cherry blossom branch (offset clear of top-right close button) */}
          <g
            data-living="tree"
            data-touched={touchedId === "tree" ? "true" : undefined}
            className="yb-living-tree"
            onPointerEnter={() => triggerTree(815, 130, true)}
            onPointerDown={() => triggerTree(815, 130, true)}
          >
            <ellipse cx="785" cy="145" rx="125" ry="72" fill="transparent" />
            <g className="yb-living-tree-blossoms">
              <rect
                x="845"
                y="62"
                width="10"
                height="6"
                className="yb-fill-blossom-soft"
                opacity={0.45}
              />
              <rect
                x="905"
                y="95"
                width="10"
                height="6"
                className="yb-fill-blossom-deep"
                opacity={0.4}
              />
            </g>
          </g>

          {MODAL_BG_GRASS_SPOTS.map((spot) => (
            <InteractiveGrassTuft
              key={spot.id}
              spot={spot}
              touched={touchedId === spot.id}
              onInteract={handleGrassOrFlower}
            />
          ))}

          {MODAL_BG_FLOWER_SPOTS.map((spot) => (
            <InteractiveFlower
              key={spot.id}
              spot={spot}
              touched={touchedId === spot.id}
              onInteract={handleGrassOrFlower}
            />
          ))}

          <LivingParticlesLayer particles={particles} />
        </svg>
      ) : null}
    </>
  )
}

/**
 * Renders the approved animated pixel-art developer vignette (laptop, mug, petals)
 * used inside loading and progress cards, with interactive hover/touch overlays on grass, flowers, and coffee.
 */
export function ModalDeveloperMedia({
  className,
  priority = false,
  interactive = true,
}: ModalMediaProps) {
  const { particles, touchedId, touchElement, spawn } =
    useLivingInteractions()

  const handleTouch = React.useCallback(
    (id: string, x: number, y: number) => {
      touchElement(id)
      spawn("pollen", x, y, 2)
    },
    [spawn, touchElement]
  )

  return (
    <div
      className={cn(
        "relative w-full max-w-[260px] select-none sm:max-w-[290px]",
        className
      )}
    >
      <Image
        src="/assets/home/yearbits-modal-developer.svg"
        alt="Illustrated developer sitting with laptop and coffee mug under blossom petals"
        width={320}
        height={223}
        unoptimized
        priority={priority}
        className="h-auto w-full select-none object-contain"
      />
      {interactive ? (
        <svg
          viewBox="0 0 405 282"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] size-full"
        >
          <circle
            data-living="coffee"
            cx="98"
            cy="224"
            r="24"
            fill="transparent"
            className="yb-living-coffee"
            onPointerEnter={() => spawn("pollen", 98, 200, 2)}
            onPointerDown={() => spawn("pollen", 98, 200, 2)}
          />
          <InteractiveGrassTuft
            spot={{ id: "dg-1", x: 54, y: 272, delay: "-0.8s", scale: 0.85 }}
            touched={touchedId === "dg-1"}
            onInteract={handleTouch}
          />
          <InteractiveGrassTuft
            spot={{ id: "dg-2", x: 356, y: 266, delay: "-1.9s", scale: 0.85 }}
            touched={touchedId === "dg-2"}
            onInteract={handleTouch}
          />
          <InteractiveFlower
            spot={{ id: "df-1", x: 38, y: 260, delay: "-0.5s", scale: 0.85 }}
            touched={touchedId === "df-1"}
            onInteract={handleTouch}
          />
          <InteractiveFlower
            spot={{ id: "df-2", x: 364, y: 256, delay: "-2.1s", scale: 0.85 }}
            touched={touchedId === "df-2"}
            onInteract={handleTouch}
          />
          <LivingParticlesLayer particles={particles} />
        </svg>
      ) : null}
    </div>
  )
}

/**
 * Full-page ambient living pixel-art backdrop for secondary content pages (/[platform], /about, /privacy, /terms).
 * Combines sakura-corner-branch, drifting clouds, flying birds, falling petals, and bottom lake-landscape
 * with interactive tree/flower hover & touch overlays.
 */
export function PageEnvironmentMedia() {
  const { particles, touchedId, touchElement, spawn, triggerTree } =
    useLivingInteractions()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Top-left sakura blossom branch */}
      <Image
        src="/assets/yearbits-live-assets/sakura-corner-branch.svg"
        alt=""
        width={760}
        height={650}
        unoptimized
        priority
        className="absolute top-0 left-0 h-auto w-44 object-contain opacity-95 sm:w-64 lg:w-80"
      />

      {/* Interactive hover zone for top-left sakura branch */}
      <svg
        viewBox="0 0 320 274"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-auto w-44 sm:w-64 lg:w-80"
      >
        <g
          data-living="tree"
          data-touched={touchedId === "env-tree" ? "true" : undefined}
          className="yb-living-tree"
          onPointerEnter={() => triggerTree(130, 95, true)}
          onPointerDown={() => triggerTree(130, 95, true)}
        >
          <ellipse cx="120" cy="100" rx="115" ry="90" fill="transparent" />
        </g>
        <LivingParticlesLayer particles={particles} />
      </svg>

      {/* Drifting pixel clouds */}
      <Image
        src="/assets/yearbits-live-assets/drifting-cloud.svg"
        alt=""
        width={490}
        height={180}
        unoptimized
        className="absolute top-28 -left-10 hidden h-auto w-60 opacity-65 md:block"
      />
      <Image
        src="/assets/yearbits-live-assets/drifting-cloud.svg"
        alt=""
        width={490}
        height={180}
        unoptimized
        className="absolute top-16 right-4 h-auto w-48 opacity-70 sm:w-72"
      />

      {/* Flying bird flock */}
      <Image
        src="/assets/yearbits-live-assets/flying-birds.svg"
        alt=""
        width={480}
        height={95}
        unoptimized
        className="absolute top-48 left-1/4 hidden h-auto w-56 opacity-60 lg:block"
      />

      {/* Drifting petals on the right */}
      <Image
        src="/assets/yearbits-live-assets/falling-petals.svg"
        alt=""
        width={420}
        height={420}
        unoptimized
        className="absolute top-40 right-0 hidden h-auto w-52 opacity-75 md:block"
      />

      {/* Bottom full-width lake & torii landscape */}
      <div className="absolute inset-x-0 bottom-0">
        {/* <Image
          src="/assets/yearbits-live-assets/lake-landscape.svg"
          alt=""
          width={1600}
          height={290}
          unoptimized
          className="h-28 w-full object-cover object-bottom opacity-95 sm:h-40 lg:h-52"
        /> */}
        <svg
          viewBox="0 0 1600 290"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <rect
            data-living="water"
            x="450"
            y="215"
            width="650"
            height="70"
            fill="transparent"
            className="yb-living-water"
            onPointerEnter={() => spawn("ripple", 760, 245, 1)}
            onPointerDown={() => spawn("ripple", 760, 245, 1)}
          />
          <InteractiveGrassTuft
            spot={{ id: "env-g1", x: 160, y: 274, delay: "0s", scale: 1.15 }}
            touched={touchedId === "env-g1"}
            onInteract={(id, x, y) => {
              touchElement(id)
              spawn("pollen", x, y, 2)
            }}
          />
          <InteractiveGrassTuft
            spot={{ id: "env-g2", x: 1220, y: 272, delay: "-1.4s", scale: 1.15 }}
            touched={touchedId === "env-g2"}
            onInteract={(id, x, y) => {
              touchElement(id)
              spawn("pollen", x, y, 2)
            }}
          />
          <InteractiveFlower
            spot={{ id: "env-f1", x: 240, y: 266, delay: "-0.7s", scale: 1.15 }}
            touched={touchedId === "env-f1"}
            onInteract={(id, x, y) => {
              touchElement(id)
              spawn("pollen", x, y, 2)
            }}
          />
          <LivingParticlesLayer particles={particles} />
        </svg>
      </div>
    </div>
  )
}

/**
 * Corner wildflower & swaying grass accents for feature cards and footer.
 */
export function GardenCornerMedia({
  size = "sm",
  showRight = true,
}: {
  size?: "sm" | "md"
  showRight?: boolean
}) {
  const heightClass = size === "md" ? "h-10 sm:h-12" : "h-8 sm:h-9"
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] overflow-hidden select-none"
    >
      <Image
        src="/assets/yearbits-live-assets/garden-corner.svg"
        alt=""
        width={953}
        height={350}
        unoptimized
        className={cn(
          "block w-auto object-contain opacity-95",
          heightClass
        )}
      />
      {showRight ? (
        <Image
          src="/assets/yearbits-live-assets/garden-corner.svg"
          alt=""
          width={953}
          height={350}
          unoptimized
          className={cn(
            "absolute right-0 bottom-0 block w-auto -scale-x-100 object-contain opacity-95",
            heightClass
          )}
        />
      ) : null}
    </div>
  )
}

/**
 * Hero card header vignette + corner wildflowers used on enabled platform lookup cards (e.g. /github).
 * Features developer-sakura-vignette.svg on top-right and garden-corner.svg on bottom corners.
 */
export function PlatformCardArtwork() {
  const { particles, touchedId, touchElement, spawn, triggerTree } =
    useLivingInteractions()

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-14 z-[1] hidden overflow-hidden select-none md:block"
      >
        <Image
          src="/assets/yearbits-live-assets/developer-sakura-vignette.svg"
          alt=""
          width={900}
          height={573}
          unoptimized
          priority
          className="h-44 w-auto object-contain opacity-95 lg:h-48"
        />
        <svg
          viewBox="0 0 900 573"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <g
            data-living="tree"
            data-touched={touchedId === "card-tree" ? "true" : undefined}
            className="yb-living-tree"
            onPointerEnter={() => triggerTree(520, 140, true)}
            onPointerDown={() => triggerTree(520, 140, true)}
          >
            <ellipse cx="480" cy="145" rx="220" ry="120" fill="transparent" />
          </g>
          <InteractiveGrassTuft
            spot={{ id: "cg-1", x: 180, y: 540, delay: "-0.6s", scale: 1.35 }}
            touched={touchedId === "cg-1"}
            onInteract={(id, x, y) => {
              touchElement(id)
              spawn("pollen", x, y, 2)
            }}
          />
          <LivingParticlesLayer particles={particles} />
        </svg>
      </div>
      <GardenCornerMedia size="md" showRight />
    </>
  )
}
