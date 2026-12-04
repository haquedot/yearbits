# Yearbits — Cinematic landscape & sprite upgrade

## What is included

- `components/cinematic-landscape.tsx`: replacement for the supplied `CinematicLandscape`.
- `components/cinematic-sprites.tsx`: replacement for the supplied `DeveloperSprite` and `CatSprite`.
- `components/cinematic-art.tsx`: shared decorative SVG primitives, illustrated assets, textured structures and palette.
- `public/assets/story/`: 14 optimized WebP artwork layers, sourced from the existing Yearbits illustrations and locally prepared textures. These are intentionally raster pixel-art assets inside a vector composition, not full vector traces.
- `public/preview-{garden,bridge,clock}.html`: static representative fixture renders of the new environment. These are design previews, not a playable story; do not copy them to production public files unless needed for review.

## Installation

1. Inspect `AGENTS.md`, the SRS, implementation tracker, `/designs/`, and `.agents/skills/yearbits-ui-design/SKILL.md`. Work only on the authorized phase branch.
2. Locate the current `cinematic-landscape.tsx` and `cinematic-sprites.tsx` by their exports. Replace them with the supplied files. Put `cinematic-art.tsx` in the same directory so the relative imports resolve. Do not duplicate the existing components.
3. Copy `public/assets/story/` into the project's `public/assets/story/`. The code expects `/assets/story/*.webp`. The existing departure logo `/assets/logos/logo_icon.png` remains unchanged.
4. Keep the existing `story-environment.ts` sampler, `SeriesPoint`, scene IDs, story manifest, and analytics data. The components use the existing `EnvironmentFrameInput` and `EnvironmentFrame['actor'|'cat']` interfaces.
5. Pass the absolute story time to the landscape in both the interactive story and video export:

```tsx
<CinematicLandscape
  {...environmentFrameInput}
  calendar={calendar}
  animationTimeSeconds={frame / fps}
/>
```

For the interactive player, use the existing playback position in seconds instead of a separate timer. Existing callers without this optional prop continue to work, but ambient phases may restart at scene boundaries because the compatibility fallback is `progress * 5`. The base environment sampler must use the same authoritative story time. Keep both paths deterministic. Do not use CSS animations, wall-clock time, requestAnimationFrame, or a separate GSAP ticker inside the export scene. HyperFrames or any renderer must seek the same story frame and wait for all image assets/fonts before capturing.

## What changed

- The square modal image is no longer stretched and hidden behind a flat water rectangle. The scene uses a dedicated sky, illustrated distant landscape, continuous textured river, separate terrain banks, sakura tree, corner branches, and garden foreground.
- Actor remains grounded at the sampler's `(x, y)` in the original 320 x 180 world. Seated illustration is isolated from the prior artwork. Walking body and two illustrated legs are articulated independently. A small breathing motion, typing highlight, cup, and night glow are included.
- Cat uses illustrated walking and sleeping assets, a separate tapping paw, and breathing. Walking and stretching are approximations using body movement and scaling; a fully articulated cat walk/sit/stretch sprite sheet is a future asset improvement. No new libraries are required.
- Dynamic petals, steam, grass, flowers, water highlights, birds and clouds remain separate layers. Ground textures do not tile. No independent browser-only CSS animation runs in the exported composition.
- Streak stones, bridge, village cottages, lanterns and repository islands now use richer illustration primitives instead of solid blocks. Bridge planks are constructed according to the existing sampled progress. The underlying world state, calendar cells, clocks, badge and departure conditions remain.
- Day, sunset and night use lighting palettes; winter/autumn use terrain color treatments. True seasonal art swaps require dedicated art plates if the original design calls for snow, foliage changes, etc.
- UI controls should continue using shadcn, semantic tokens, tactile shadow styles and approved primitives. The decorative SVG elements here are illustration primitives, not replacement UI elements.

## Integration verification (required before PR)

- [ ] Run existing typecheck/lint/test/build scripts, resolve any mismatches against the actual repository's types and lint rules.
- [ ] Confirm `seeded()` is stable and `sampleEnvironmentFrame()` returns the expected positions. Verify all scene IDs and season strings against the actual sampler.
- [ ] Review the actual story frame-by-frame across all scenes at desktop/mobile sizes; characters must stand on land/bridge (adjust sampler waypoints if necessary). In particular, ensure actors don't enter river when walking between banks; preserve analytics-derived narrative timing.
- [ ] Confirm seated facing direction, cup anchor and steam coordinates; adjust in the environment sampler if the current offsets differ.
- [ ] Check camera bounds and avoid exposing edges at extreme zoom/pan. Verify existing text overlays still have safe readable space.
- [ ] Ensure `prefers-reduced-motion` is passed to the sampler; check seek/replay/pause and frame consistency.
- [ ] Ensure every local image resolves in the interactive player and in the video-render worker, including same-origin asset hosting or bundling. Do not fetch arbitrary external image URLs during rendering.
- [ ] Render actual MP4 samples, verify movement, audio sync, export sizes, frame determinism, no missing artwork or duplicate effects. Test the night SVG filters in Chromium.
- [ ] Keep existing results and metrics intact. This package changes only scenery and sprites, not story analytics or the SRS's functional behavior.
- [ ] Commit incrementally, raise phase PR, stop for manual review; do not merge or start subsequent phases automatically.

## Validation and limitations

The three TSX source files were syntax-checked/transpiled using TypeScript. Representative static SVG fixture output was rasterized for visual inspection. A full repository was not supplied: no full project typecheck, real sampler verification, browser animation playback, or actual MP4 export was performed. A headless Chromium screenshot attempt timed out in this environment; CairoSVG previews do not fully support night lighting filters. The fixture HTML is illustrative and does not replace end-to-end testing. The cutout walking body is from an earlier Yearbits storyboard, so its native detail is lower than the seated art; replace it with approved high-resolution multi-pose sprites later if needed.
