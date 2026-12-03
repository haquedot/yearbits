# Yearbits Architecture & Design System Guide

## 1. Feature-First Folder Layout

```text
src/
├── app/                     # Next.js App Router pages, layouts, and route handlers (thin composition only)
├── components/
│   ├── layout/              # Shared app shell (AppHeader, AppFooter, ThemeToggle)
│   ├── providers/           # Client boundary providers (MotionProvider)
│   └── ui/                  # Official shadcn components + sanctioned layout/typography/media/motion primitives
├── config/                  # Central app metadata, limits, and Framer Motion presets
├── features/
│   ├── landing/             # Landing & Phase 01 foundation shell preview
│   ├── wrapped/             # Provider-neutral contracts, Zod schemas, platform registry, server orchestration
│   ├── github/              # GitHub vertical provider slice (Phase 02)
│   ├── story-player/        # Provider-neutral cinematic story player & scene manifest
│   ├── environment/         # Deterministic living pixel-art SVG sprite & sky animation engine
│   ├── audio/               # Synchronized soundtrack, ambience, and SFX timeline & mixer
│   ├── sharing/             # Summary view, social modals, & static PNG export
│   └── video-export/        # HyperFrames (Apache 2.0) MP4 video composition, queue & export dialog
├── hooks/                   # Shared client hooks
├── lib/
│   ├── dates.ts             # Deterministic UTC calendar helpers
│   ├── errors.ts            # Structured error taxonomy & safe public error serialization
│   ├── utils.ts             # Shared class-name merge helper (cn)
│   └── server/              # Server-only utilities (env validation, etc.)
└── styles/
    ├── tokens.css           # Exact brand anchors & semantic light/dark CSS variables
    ├── tactile.css          # Dual interior light/dark tactile shadows & interaction utilities
    └── motion.css           # Reduced-motion CSS fallbacks
```

## 2. Import & Server/Client Boundaries

Enforced automatically via `eslint.config.mjs` and verified in `src/lib/__tests__/eslint-boundaries.integration.test.ts`:

1. **Provider isolation:** Provider modules (`src/features/github/*`, future providers) cannot import each other.
2. **Core neutrality:** `src/features/wrapped` (excluding `providers.server.ts`) and `src/features/story-player` cannot import concrete providers.
3. **Server registry composition:** Only `src/features/wrapped/registry/providers.server.ts` wires concrete `WrappedProvider` adapters into `ProviderRegistry` via `adaptProvider` and runtime `recapSchema` validation.
4. **Server-only protection:** Files in `src/lib/server/*`, `src/features/*/server/*`, and `*.server.ts` import `"server-only"` and cannot be imported from `src/components/**` or client feature components/hooks.

## 3. Strict shadcn & Token Policy

- **Brand palette anchors (`src/styles/tokens.css`):** `#EAEBD0` (cream), `#DA6C6C` (coral), `#CD5656` (red), `#AF3E3E` (deep red), mapped to accessible semantic CSS custom properties and Tailwind v4 `@theme inline` tokens in `src/app/globals.css`.
- **Tactile elevation (`src/styles/tactile.css`):** `shadow-tactile`, `shadow-tactile-sm`, `shadow-tactile-inset`, `shadow-tactile-primary`, and `shadow-tactile-flat`.
- **Sanctioned primitives (`src/components/ui/`):** Use `Container`, `Surface`, `Stack`, `Flex`, `Grid`, `Heading`, `Text`, `AppLink`, `MotionBox`, `Heatmap`, `BrandLogo`, `HeroSceneMedia`, `PlatformIcon`, and official shadcn components (`Button`, `Card`, `Input`, `InputGroup`, `Field`, `Select`, `Tabs`, `ToggleGroup`, `Dialog`, `Sheet`, `Alert`, `Progress`, `Skeleton`, `Spinner`, `Tooltip`, `DropdownMenu`, `Badge`, `Avatar`, `Separator`, `Sonner`, `Chart`).
- **Icons:** Only `lucide-react` is permitted.
- **Motion:** Wrapped globally in `<MotionConfig reducedMotion="user">`. Transitions are 250–450ms (`src/config/motion.ts`).

### Approved UI Exceptions

The following files are explicit, narrowly scoped exceptions to the raw HTML/color ESLint restrictions:

1. `src/app/layout.tsx` — Root document `<html>` and `<body>` elements required by Next.js App Router.
2. `src/components/ui/**` — Internal DOM implementations of sanctioned UI primitives and shadcn registry components.
3. `src/components/ui/chart.tsx` — Vendor-generated shadcn/Recharts selector overrides (`stroke='#ccc'`, `stroke='#fff'`).
4. `src/features/sharing/server/render-image*.tsx` (Phase 04) — Non-interactive server-only `ImageResponse` template requiring Satori-supported static markup and inline color constants.
5. `src/components/ui/video-composition-frame.tsx` (Enhancement Phase E) — Standalone DOM/HTML composition bundled via `esbuild` for headless Chrome frame capture under HyperFrames (`@hyperframes/producer`).

## 4. Video Composition Architecture (`ENH-E-01`)

- **Engine & License:** Yearbits uses `@hyperframes/producer` (HeyGen HyperFrames, **Apache 2.0**) rather than Remotion, eliminating team-size commercial licensing restrictions and reusing the same `StoryManifest` (`src/features/story-player/lib/story-manifest.ts`), `CinematicLandscape` deterministic frame renderer, and `story-audio-timeline.ts` audio cues.
- **Execution & Deployment Strategy:** Video rendering runs behind the `VideoRenderQueue` abstraction (`src/features/video-export/server/video-queue.ts`) paired with Node.js route handlers (`POST /api/v1/export/video`, `GET/DELETE /api/v1/export/video/[jobId]`) gated by `YEARBITS_VIDEO_EXPORT=1`.
  - **Local / Single-Node Container:** Bundles `composition/entry.tsx` via `esbuild`, mixes WAV audio tracks via `ffmpeg`, renders headless Chrome frames via `@hyperframes/producer`, encodes H.264 + AAC `.mp4` in an isolated per-job temp directory under `os.tmpdir()/yearbits-video/`, binds downloads to an `HttpOnly` SameSite-Strict owner cookie (plus matching GitHub session for private totals), and auto-expires files after 15 minutes.
  - **Multi-Instance / Serverless:** Short-lived serverless functions are unsuitable for headless Chrome + FFmpeg execution; production scaling keeps `YEARBITS_VIDEO_EXPORT=0` on web-only serverless edges or delegates `RenderVideo` behind `VideoRenderQueue` to a dedicated Node/container worker with Chromium (`PRODUCER_HEADLESS_SHELL_PATH` / `npx hyperframes browser ensure`) and FFmpeg installed.

