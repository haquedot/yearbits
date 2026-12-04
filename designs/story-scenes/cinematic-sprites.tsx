import type { EnvironmentFrame } from "@/features/environment/story-environment"
import { StoryImage, art } from "./cinematic-art"

type MotionOptions = { animationTimeSeconds?: number; reducedMotion?: boolean }
const wave = (t: number, period: number) => Math.sin((t / period) * Math.PI * 2)

/** World-space coordinates remain compatible with the original 320 × 180 scene.
 * All transforms are pure functions of the sampled frame, never browser time. */
export function DeveloperSprite({ x, y, facing, step, walking, seated, badge, typing, night,
  animationTimeSeconds, reducedMotion = false }: EnvironmentFrame["actor"] & MotionOptions) {
  const t = animationTimeSeconds ?? step / 8
  const stride = reducedMotion || !walking ? 0 : wave(t, .72)
  const bob = reducedMotion ? 0 : walking ? -Math.abs(stride) * .65 : wave(t, 3.6) * .12
  const keyTap = !reducedMotion && typing ? Math.abs(wave(t, .24)) : 0
  return (
    <g transform={`translate(${x} ${y}) scale(${facing} 1)`} data-actor-pose={seated ? "seated" : walking ? "walk" : "idle"}>
      <ellipse cx={0} cy={1} rx={seated ? 15 : 7.7} ry={2.1} fill={art.ink} opacity={.22}/>
      {seated ? (
        <g transform={`translate(0 ${bob})`}>
          {/* Original illustration faces left; flip within the actor group to face right. */}
          <g transform="scale(-1 1)">
            <StoryImage name="developer-seated" x={-12.7} y={-26.5} width={24.55} height={26.5}/>
          </g>
          {night && <path d="M4-15L11-16 14-7 6-6Z" fill={art.goldLight} opacity={.12 + keyTap * .06}/>}
          {typing && <g transform={`translate(0 ${keyTap * .18})`}>
            <path d="M4.4-8.6l2.5-.4 1.2.7-1.2.6-2.4.2z" fill={art.skin}/>
            <path d="M4.6-8.8l1.9-.3" stroke={art.skinLight} strokeWidth={.35}/>
          </g>}
          {/* Cup at the original sampler's steam anchor (x + facing * ~14). */}
          <g transform="translate(14 -1)">
            <path d="M-2.1-3.8h4.2v.7h1.4v2.5H2v.7h-4.1z" fill={art.woodDark}/>
            <path d="M-1.8-3.5h3.5v3.4h-3.5z" fill={art.cream}/>
            <path d="M-1.4-3.3h2.7v.65h-2.7z" fill={art.wood}/>
            <path d="M1.8-2.8h1.05v1.65h-1.05" fill="none" stroke={art.cream} strokeWidth={.42}/>
            <path d="M-.95-1.95h.7v.45h.45v-.45h.7v.8h-.45v.45h-.9v-.45h-.5z" fill={art.red}/>
          </g>
        </g>
      ) : (
        <g transform={`translate(0 ${bob}) scale(.22)`}>
          {/* Original crop coordinates relative to the shared hip/ground anchors.
              Each illustrated leg pivots independently. */}
          <g transform={`rotate(${stride * -13} -1 -56)`}>
            <StoryImage name="developer-leg-right" x={-6} y={-60} width={40} height={60}/>
          </g>
          <g transform={`rotate(${stride * 13} -8 -56)`}>
            <StoryImage name="developer-leg-left" x={-30} y={-60} width={37} height={61}/>
          </g>
          <StoryImage name="developer-walk-body" x={-32} y={-147} width={63} height={94}/>
          {badge && <g transform="translate(-16 -78)"><path d="M-4-4h8v8h-8z" fill={art.gold}/><path d="M-2-2h4v4h-4z" fill={art.cream}/></g>}
        </g>
      )}
    </g>
  )
}

export function CatSprite({ x, y, facing, pose, step, animationTimeSeconds,
  reducedMotion = false }: EnvironmentFrame["cat"] & MotionOptions) {
  const t = animationTimeSeconds ?? step / 8
  const resting = pose === "sleep" || pose === "tap"
  const breath = reducedMotion ? 1 : 1 + wave(t, 3.8) * .019
  const tap = !reducedMotion && pose === "tap" ? Math.max(0, wave(t, .7)) * .65 : 0
  const bounce = !reducedMotion && pose === "walk" ? -Math.abs(wave(t, .38)) * .45 : 0
  const stretch = !reducedMotion && pose === "stretch" ? 1 + Math.max(0, wave(t, 2)) * .12 : 1
  return (
    <g transform={`translate(${x} ${y}) scale(${facing} 1)`} data-cat-pose={pose}>
      <ellipse cx={0} cy={.6} rx={7} ry={1.45} fill={art.ink} opacity={.21}/>
      {resting ? (
        <g transform={`scale(1 ${breath})`}>
          <StoryImage name="cat-sleep" x={-7.5} y={-9.3} width={15} height={9.3}/>
          <g transform={`translate(${tap * .35} ${-tap})`}>
            <StoryImage name="cat-part-1" x={-7.5} y={-9.3} width={15} height={9.3}/>
          </g>
        </g>
      ) : (
        <g transform={`translate(0 ${bounce}) scale(${stretch} 1)`}>
          <StoryImage name="cat-walk" x={-7} y={-14.8} width={14} height={14.8}/>
        </g>
      )}
    </g>
  )
}
