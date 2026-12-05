import { useId } from "react"

import type { EnvironmentFrame } from "@/features/environment/story-environment"
import { StoryImage, art } from "./cinematic-art"

type MotionOptions = { animationTimeSeconds?: number; reducedMotion?: boolean }
const wave = (t: number, period: number) =>
  Math.sin((t / period) * Math.PI * 2)

function footCycle(cycle: number, reach: number, lift: number) {
  const phase = cycle % 1
  if (phase < 0.6) return { x: reach * (1 - 2 * phase / 0.6), lift: 0 }
  const swing = (phase - 0.6) / 0.4
  return { x: -reach * Math.cos(Math.PI * swing), lift: lift * Math.sin(Math.PI * swing) }
}

function developerLeg(foot: ReturnType<typeof footCycle>, hip: number) {
  const angle = -Math.asin(foot.x / 12)
  const vertical = 56 * (1 - Math.cos(angle)) - foot.lift / 0.22
  return `translate(0 ${vertical}) rotate(${angle * 180 / Math.PI} ${hip} -56)`
}

/**
 * World-space coordinates remain aligned with the 320 × 180 stage.
 * All transforms are pure functions of sampled story time (`animationTimeSeconds`).
 */
export function DeveloperSprite({
  x,
  y,
  facing,
  step,
  stridePhase,
  walking,
  seated,
  badge,
  typing,
  night,
  animationTimeSeconds,
  reducedMotion = false,
}: EnvironmentFrame["actor"] & MotionOptions) {
  const t = animationTimeSeconds ?? step / 8
  const moving = walking && !reducedMotion
  const stride = moving ? wave(stridePhase, 1) : 0
  const planted = { x: 0, lift: 0 }
  const rightFoot = moving ? footCycle(stridePhase, 3.6, 1.6) : planted
  const leftFoot = moving ? footCycle(stridePhase + 0.5, 3.6, 1.6) : planted
  const torsoSway = reducedMotion ? 0 : walking ? 2 + stride * 1.4 : wave(t, 3.6) * 0.45
  const bob = reducedMotion
    ? 0
    : walking
      ? -Math.abs(stride) * 0.52
      : wave(t, 3.6) * 0.14
  const keyTap = !reducedMotion && typing ? Math.abs(wave(t, 0.24)) : 0
  const blink = !reducedMotion && seated && (t % 4.5) > 4.34 ? 0.92 : 1

  return (
    <g
      transform={`translate(${x} ${y}) scale(${facing} 1)`}
      data-actor-pose={seated ? "seated" : walking ? "walk" : "idle"}
    >
      <ellipse
        cx={0}
        cy={1}
        rx={seated ? 15 : 7.7 - Math.abs(stride) * 0.6}
        ry={2.1}
        fill={art.ink}
        opacity={0.22}
      />
      {seated ? (
        <g transform={`translate(0 ${bob}) scale(1 ${blink === 1 ? 1 : 0.992})`}>
          {/* Original illustration faces left; flip within actor group to face right. */}
          <g transform="scale(-1 1)">
            <StoryImage
              name="developer-seated"
              x={-12.7}
              y={-26.5}
              width={24.55}
              height={26.5}
            />
          </g>
          {night && (
            <path
              d="M4-15L11-16 14-7 6-6Z"
              fill={art.goldLight}
              opacity={0.14 + keyTap * 0.08}
            />
          )}
          {typing && (
            <g transform={`translate(0 ${keyTap * 0.22})`}>
              <path
                d="M4.4-8.6l2.5-.4 1.2.7-1.2.6-2.4.2z"
                fill={art.skin}
              />
              <path
                d="M4.6-8.8l1.9-.3"
                stroke={art.skinLight}
                strokeWidth={0.35}
              />
            </g>
          )}
          {/* Coffee mug anchored at exact steam emission origin (x + facing * 14). */}
          <g transform="translate(14 -1)">
            <path
              d="M-2.1-3.8h4.2v.7h1.4v2.5H2v.7h-4.1z"
              fill={art.woodDark}
            />
            <path d="M-1.8-3.5h3.5v3.4h-3.5z" fill={art.cream} />
            <path d="M-1.4-3.3h2.7v.65h-2.7z" fill={art.wood} />
            <path
              d="M1.8-2.8h1.05v1.65h-1.05"
              fill="none"
              stroke={art.cream}
              strokeWidth={0.42}
            />
            <path
              d="M-.95-1.95h.7v.45h.45v-.45h.7v.8h-.45v.45h-.9v-.45h-.5z"
              fill={art.red}
            />
          </g>
        </g>
      ) : (
        <g transform="scale(.22)">
          {/* Independently articulated legs with alternating foot lift and forward swing */}
          <g transform={developerLeg(rightFoot, -1)}>
            <StoryImage
              name="developer-leg-right"
              x={-6}
              y={-60}
              width={40}
              height={60}
            />
          </g>
          <g transform={developerLeg(leftFoot, -8)}>
            <StoryImage
              name="developer-leg-left"
              x={-30}
              y={-60}
              width={37}
              height={61}
            />
          </g>
          <g transform={`translate(0 ${bob / 0.22}) rotate(${torsoSway} -2 -70)`}>
            <StoryImage
              name="developer-walk-body"
              x={-32}
              y={-147}
              width={63}
              height={94}
            />
            {badge && (
              <g transform="translate(-16 -78)">
                <path d="M-4-4h8v8h-8z" fill={art.gold} />
                <path d="M-2-2h4v4h-4z" fill={art.cream} />
              </g>
            )}
          </g>
        </g>
      )}
    </g>
  )
}

export function CatSprite({
  x,
  y,
  facing,
  pose,
  step,
  stridePhase,
  animationTimeSeconds,
  reducedMotion = false,
}: EnvironmentFrame["cat"] & MotionOptions) {
  const t = animationTimeSeconds ?? step / 8
  const bodyClipId = useId()
  const resting = pose === "sleep" || pose === "tap" || pose === "sit"
  const breath = reducedMotion ? 1 : 1 + wave(t, 3.8) * 0.022
  const tap =
    !reducedMotion && pose === "tap" ? Math.max(0, wave(t, 0.7)) * 0.75 : 0
  const sitTail =
    !reducedMotion && pose === "sit" ? wave(t, 2.2) * 0.45 : 0
  const walking = !reducedMotion && pose === "walk"
  const bounce = walking ? -Math.abs(wave(stridePhase, 1)) * 0.28 : 0
  const stretch =
    !reducedMotion && pose === "stretch"
      ? 1 + Math.max(0, wave(t, 2)) * 0.11
      : 1
  const stretchDip =
    !reducedMotion && pose === "stretch"
      ? Math.max(0, wave(t, 2)) * 0.45
      : 0

  return (
    <g
      transform={`translate(${x} ${y}) scale(${facing} 1)`}
      data-cat-pose={pose}
    >
      <ellipse
        cx={0}
        cy={0.6}
        rx={pose === "walk" ? 6.6 : 7}
        ry={1.45}
        fill={art.ink}
        opacity={0.21}
      />
      {resting ? (
        <g transform={`scale(1 ${breath})`}>
          <StoryImage
            name="cat-sleep"
            x={-7.5}
            y={-9.3}
            width={15}
            height={9.3}
          />
          <g
            transform={`translate(${tap * 0.35 + sitTail * 0.2} ${-tap}) rotate(${sitTail * 2} -4 -3)`}
          >
            <StoryImage
              name="cat-part-1"
              x={-7.5}
              y={-9.3}
              width={15}
              height={9.3}
            />
          </g>
        </g>
      ) : pose === "walk" ? (
        <>
          <clipPath id={bodyClipId}>
            <rect x={-7} y={-15} width={14} height={11.4} />
          </clipPath>
          {[
            { x: -3.8, phase: 0.5, color: art.wood },
            { x: 3.1, phase: 0, color: art.wood },
            { x: -2.9, phase: 0, color: art.gold },
            { x: 4.1, phase: 0.5, color: art.goldLight },
          ].map((paw) => {
            const foot = walking ? footCycle(stridePhase + paw.phase, 2.4, 1.25) : { x: 0, lift: 0 }
            const joint = paw.x + foot.x * 0.55 - 0.4
            const toes = paw.x + foot.x
            return (
              <path key={paw.x} d={`M${paw.x} -5.1 L${joint} -2.1 L${toes} ${-foot.lift} h.65`}
                fill="none" stroke={paw.color} strokeWidth={1.25} strokeLinecap="round" />
            )
          })}
          <g transform={`translate(0 ${bounce})`} clipPath={`url(#${bodyClipId})`}>
            <StoryImage name="cat-walk" x={-7} y={-14.8} width={14} height={14.8} />
          </g>
        </>
      ) : (
        <g
          transform={`translate(0 ${stretchDip}) scale(${stretch} ${1 / Math.sqrt(stretch)})`}
        >
          <StoryImage
            name="cat-walk"
            x={-7}
            y={-14.8}
            width={14}
            height={14.8}
          />
        </g>
      )}
    </g>
  )
}
