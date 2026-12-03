import type { EnvironmentFrame } from "@/features/environment/story-environment"

export function DeveloperSprite({
  x,
  y,
  facing,
  step,
  walking,
  seated,
  badge,
  typing,
  night,
}: EnvironmentFrame["actor"]) {
  const lift = walking ? step % 2 : 0
  return (
    <g
      transform={`translate(${Math.round(x)} ${Math.round(y)}) scale(${facing} 1)`}
    >
      <path d="M-10 1h22v2h-22Z" fill="var(--story-ink)" opacity=".26" />
      <g transform={`translate(0 ${-lift + (seated ? 4 : 0)})`}>
        <path d="M-7-21h10v3h2v8H2v2h-8v-3h-2v-7h1Z" fill="var(--story-wood)" />
        <path d="M-7-22h9v2h3v4h-4v-2h-5v5h-4v-7h1Z" fill="var(--story-ink)" />
        <path d="M2-15h1v2H2Z" fill="var(--story-ink)" />
        <path d="M-6-11h8v3h2v7h-11v-7h1Z" fill="var(--brand-red)" />
        <path d="M-5-5h6v4h-6Z" fill="var(--brand-deep-red)" />
        <path d="M-11-9h2v-2h4v10h-6Z" fill="var(--story-earth)" />
        <path d="M-10-8h3v2h-3Z" fill="var(--story-wood)" />
        {badge && <path d="M-10-5h3v3h-3Z" fill="var(--story-lantern)" />}
        <path
          d={seated ? "M-5-2H4v2h3v2H-5Z" : "M-5-2h4v4h-4zM0-2h4v4H0Z"}
          fill="var(--story-ink)"
        />
        {walking && (
          <path
            d={
              step < 2 ? "M-6 1h5v3h-5zM2 0h5v2H2Z" : "M-8 0h5v2h-5zM1 1h6v3H1Z"
            }
            fill="var(--story-ink)"
          />
        )}
      </g>
      {seated && (
        <>
          <path d="M5-6h7v4H6v2H2v-2h3Z" fill="var(--story-snow)" />
          <path
            d="M6-5h5v2H6Z"
            fill={night ? "var(--story-lantern)" : "var(--story-water)"}
          />
          <path
            d={typing && step % 2 ? "M1-3h5v1H1Z" : "M1-2h5v1H1Z"}
            fill="var(--story-wood)"
          />
          <path d="M13-3h3v3h-3zM16-2h1v1h-1Z" fill="var(--story-snow)" />
        </>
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
}: EnvironmentFrame["cat"]) {
  const body = {
    walk: "M-5-4h9v-2h2v2h2v4H-5Z",
    tap: "M-5-5h8v-2h2v2h2v4h-2v1H-5Z",
    sleep: "M-6-2h2v-2h9v2h2v2H-6Z",
    stretch: "M-7-4h4v1h7v-2h3v4H4v1H-7Z",
    sit: "M-3-5h4v-3h2v2h2v-1h2v5h-2v2h-8Z",
  }[pose]
  return (
    <g
      transform={`translate(${Math.round(x)} ${Math.round(y)}) scale(${facing} 1)`}
      data-cat-pose={pose}
    >
      <path d="M-7 1h15v1H-7Z" fill="var(--story-ink)" opacity=".24" />
      <path
        d={
          pose === "sleep"
            ? "M-7-2h2v2h-2Z"
            : step < 2
              ? "M-8-6h2v3h2v2h-3v-2h-1Z"
              : "M-9-4h2v1h3v2h-4v-1h-1Z"
        }
        fill="var(--story-cat)"
      />
      <path d={body} fill="var(--story-cat)" />
      <path
        d={pose === "sleep" ? "M3-2h2v1H3Z" : "M5-4h1v1H5Z"}
        fill="var(--story-ink)"
      />
      {pose === "walk" && (
        <path
          d={step < 2 ? "M-5 0h2v2h-2zM1 0h2v1H1Z" : "M-3 0h2v1h-2zM3 0h2v2H3Z"}
          fill="var(--story-wood)"
        />
      )}
      {((pose === "tap" && step < 2) || pose === "stretch") && (
        <path d="M5-1h4v1H5Z" fill="var(--story-cat)" />
      )}
    </g>
  )
}
