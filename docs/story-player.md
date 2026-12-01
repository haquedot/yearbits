# Yearbits Story Player & Scene Architecture (Phase 03)

The Yearbits story player (`src/features/story-player`) is strictly **provider-neutral**: it accepts any validated `Recap` object from `@/features/wrapped` and never imports concrete platform code such as `src/features/github`.

## Core Modules

- `hooks/use-story-player.ts` — Manages active scene index clamping, explicit intro Start semantics, per-scene timer cleanup (`7000ms` default), `visibilitychange` auto-pause, `externalPause` for open dialogs, manual pause preservation, and `prefers-reduced-motion` defaults.
- `components/StoryPlayer.tsx` — Coordinates segmented progress navigation, accessible transport controls (Start / Play / Pause / Previous / Next / Replay), Help dialog, keyboard navigation (`ArrowLeft` / `ArrowRight` / `Space` outside editable/interactive targets), horizontal touch swipes without blocking vertical scroll, and `aria-live="polite"` scene announcements.
- `components/SceneRenderer.tsx` — Exhaustively switches on the `Scene["kind"]` discriminated union:
  - `hero` (`HeroScene.tsx`)
  - `metric` (`MetricScene.tsx`)
  - `heatmap` (`HeatmapScene.tsx`)
  - `chart` (`ChartScene.tsx` — lazy-loaded Recharts bar chart with interactive `<Table>` fallback)
  - `breakdown` (`BreakdownScene.tsx`)
  - `message` (`MessageScene.tsx` — zero-activity, pre-account year, and calendar-unavailable states)
  - `summary` (`SummaryScene.tsx` — Finale preview, Replay, Lookup navigation, and Phase 04 summary/export notice)
- `components/StoryLoadingState.tsx` & `components/StoryErrorState.tsx` — Indeterminate modal loading progress (no fabricated percentages) and distinct typed error recovery views (`400`, `403`, `404`, `429`, `502`, `503`, `504`) with focus management.

## Extending with New Scenes or Providers

1. Define any new metric/series builders inside the concrete provider slice (`src/features/<platform>/`).
2. Emit standard `Scene` union objects from the provider's `buildRecap` adapter and validate with `recapSchema`.
3. Only add a new `Scene["kind"]` to `src/features/wrapped/contracts/scene.ts` and `SceneRenderer.tsx` when an experience pattern is genuinely reusable across platforms.

