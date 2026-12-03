/* eslint-disable @next/next/no-img-element -- Standalone HyperFrames composition bundle runs outside Next.js image loader */
import { CinematicLandscape } from "./cinematic-landscape"

import {
  buildSummaryDeck,
  formatCompactStoryValue,
  formatStoryFactValue,
  SCENE_META,
  splitSceneFacts,
} from "@/features/story-player/lib/scene-presentation"
import { worldAtFrame } from "@/features/story-player/lib/story-manifest"
import { sourceFrame, type VideoComposition } from "@/features/video-export/video-export"

/** Captures the same scenery as the interactive stage, with export-safe typography and integrated summary cards. */
export function VideoCompositionFrame({ composition, seconds }: {
  composition: VideoComposition
  seconds: number
}) {
  const { manifest, aspect, username, displayName, asOf } = composition
  const frame = sourceFrame(composition, seconds)
  const { scene, previous, progress, world } = worldAtFrame(manifest, frame)
  const meta = SCENE_META[scene.id]
  const title = scene.id === "arrival" ? `${displayName}'s ${manifest.year} on GitHub` : scene.title
  const total = manifest.totalFrames / manifest.fps
  const { hero, secondary } = splitSceneFacts(scene)
  const isSummaryScene = scene.id === "finale" || scene.id === "departure"
  const summaryDeck = isSummaryScene ? buildSummaryDeck(scene.facts) : null
  const hudStat = isSummaryScene
    ? (summaryDeck?.personality ?? summaryDeck?.headline ?? hero)
    : hero

  return (
    <main
      className={`video-frame video-${aspect}${isSummaryScene ? " video-summary-mode" : ""}`}
      data-story-frame={frame}
      data-video-scene={scene.id}
    >
      <header className="video-header">
        <div className="video-brand"><img src="/assets/logos/logo_icon.png" alt="" />yearbits.</div>
        <div className="video-identity">{displayName} · @{username} · {manifest.year}</div>
      </header>
      <section className="video-content">
        <div className="video-art">
          <CinematicLandscape
            calendar={manifest.calendar} world={world} targetWorld={scene.world}
            sceneId={scene.id} previousId={previous?.id} progress={progress}
            fps={manifest.fps} seed={manifest.seed} frame={frame}
            animationTimeSeconds={frame / manifest.fps}
          />
          <div className="video-hud" aria-hidden="true">
            <div className="video-hud-pill video-hud-chapter">
              <span className="video-hud-tag">{meta.chapter}</span>
              <span className="video-hud-name">{displayName}</span>
            </div>
            {hudStat && (
              <div className="video-hud-pill video-hud-stat">
                <span className="video-hud-tag">{hudStat.label}</span>
                <strong className="video-hud-value">{formatStoryFactValue(hudStat)}</strong>
              </div>
            )}
          </div>
        </div>
        <div className="video-copy">
          <div className="video-copy-meta">
            <span className={`video-chapter video-tone-${meta.accent}`}>{meta.chapter}</span>
            <span className="video-copy-handle">@{username} · {manifest.year}</span>
          </div>
          <h1>{title}</h1>
          <p className="video-narration">{scene.narration}</p>

          {isSummaryScene && summaryDeck ? (
            <div className="video-summary-deck">
              <div className="video-summary-banner">
                <div className="video-summary-person">
                  <span className="video-pixel-label">{manifest.year} Year in Review</span>
                  <strong>{displayName}</strong>
                  <span className="video-mono-sub">@{username} · {manifest.timezone}</span>
                </div>
                <div className="video-summary-badges">
                  {summaryDeck.personality && (
                    <span className="video-personality-pill">{summaryDeck.personality.value}</span>
                  )}
                  {summaryDeck.headline && (
                    <div className="video-headline-stat">
                      <span className="video-pixel-label">{summaryDeck.headline.label}</span>
                      <strong>{formatStoryFactValue(summaryDeck.headline)}</strong>
                    </div>
                  )}
                </div>
              </div>

              {summaryDeck.groups.length > 0 && (
                <div className="video-summary-groups" data-groups={summaryDeck.groups.length}>
                  {summaryDeck.groups.map((group) => (
                    <div key={group.id} className="video-summary-card">
                      <div className={`video-summary-card-head video-tone-${group.tone}`}>{group.title}</div>
                      <dl className="video-summary-list">
                        {group.items.map((item) => (
                          <div key={item.label} className="video-summary-row">
                            <dt>{item.label}</dt>
                            <dd className={item.mono ? "is-mono" : undefined}>{item.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {hero && (
                <div className="video-hero-stat">
                  <div className={`video-hero-badge video-tone-${meta.accent}`}>{hero.label}</div>
                  <div className="video-hero-readout">
                    <strong>{formatCompactStoryValue(hero)}</strong>
                    {hero.unit && hero.unit !== "%" && <span className="video-hero-unit">{hero.unit}</span>}
                  </div>
                </div>
              )}

              {scene.id === "projects" && scene.facts.length > 0 && (
                <div className="video-repo-list">
                  {(() => {
                    const peak = Math.max(1, ...scene.facts.map((item) => (typeof item.value === "number" ? item.value : 0)))
                    return scene.facts.slice(0, 4).map((fact) => {
                      const pct = Math.round(((typeof fact.value === "number" ? fact.value : 0) / peak) * 100)
                      return (
                        <div key={fact.label} className="video-repo-row">
                          <div className="video-repo-head">
                            <span className="video-repo-name">{fact.label}</span>
                            <strong>{formatStoryFactValue(fact)}</strong>
                          </div>
                          <div className="video-repo-bar"><span style={{ width: `${pct}%` }} /></div>
                        </div>
                      )
                    })
                  })()}
                </div>
              )}

              {scene.id === "rhythm" && secondary.length > 0 && (
                <div className="video-cadence-grid">
                  {secondary.map((fact) => {
                    const isPeak = String(hero?.value) === fact.label
                    return (
                      <div key={fact.label} className={`video-cadence-pill${isPeak ? " is-peak" : ""}`}>
                        <span>{fact.label.slice(0, 3)}</span>
                        <strong>{formatCompactStoryValue(fact)}</strong>
                      </div>
                    )
                  })}
                </div>
              )}

              {scene.id !== "projects" && scene.id !== "rhythm" && secondary.length > 0 && (
                <dl className="video-facts">
                  {secondary.map((fact) => (
                    <div key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{formatStoryFactValue(fact)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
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
