/* eslint-disable @next/next/no-img-element -- Standalone HyperFrames composition bundle runs outside Next.js image loader */
import { CinematicLandscape } from "./cinematic-landscape"

import { worldAtFrame } from "@/features/story-player/lib/story-manifest"
import { sourceFrame, type VideoComposition } from "@/features/video-export/video-export"

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })

/** Captures the same scenery as the interactive stage, with export-safe typography. */
export function VideoCompositionFrame({ composition, seconds }: {
  composition: VideoComposition
  seconds: number
}) {
  const { manifest, aspect, username, displayName, asOf } = composition
  const frame = sourceFrame(composition, seconds)
  const { scene, previous, progress, world } = worldAtFrame(manifest, frame)
  const title = scene.id === "arrival" ? `${displayName}'s ${manifest.year} on GitHub` : scene.title
  const total = manifest.totalFrames / manifest.fps
  return (
    <main className={`video-frame video-${aspect}`} data-story-frame={frame} data-video-scene={scene.id}>
      <header className="video-header">
        <div className="video-brand"><img src="/assets/logos/logo_icon.png" alt="" />yearbits.</div>
        <div className="video-identity">@{username} · {manifest.year}</div>
      </header>
      <section className="video-content">
        <div className="video-art">
          <CinematicLandscape
            calendar={manifest.calendar} world={world} targetWorld={scene.world}
            sceneId={scene.id} previousId={previous?.id} progress={progress}
            fps={manifest.fps} seed={manifest.seed} frame={frame}
            animationTimeSeconds={frame / manifest.fps}
          />
        </div>
        <div className="video-copy">
          <h1>{title}</h1>
          <p>{scene.narration}</p>
          {scene.facts.length > 0 && (
            <dl className="video-facts">
              {scene.facts.map(({ label, value, unit }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{typeof value === "number" ? number.format(value) : value}{unit === "%" ? "%" : unit ? ` ${unit}` : ""}</dd>
                </div>
              ))}
            </dl>
          )}
          {(scene.disclosure || scene.coverage === "partial") && (
            <p className="video-disclosure">{[scene.coverage === "partial" ? "Partial coverage" : "", scene.disclosure].filter(Boolean).join(" · ")}</p>
          )}
        </div>
      </section>
      <footer className="video-footer">
        <span>Through {asOf} (UTC)</span>
        <span>{manifest.scope === "owner-aggregate" ? "Includes authorized private totals" : "Public GitHub activity"}</span>
        <div className="video-progress" aria-hidden="true"><span style={{ transform: `scaleX(${(frame + 1) / (total * manifest.fps)})` }} /></div>
      </footer>
    </main>
  )
}
