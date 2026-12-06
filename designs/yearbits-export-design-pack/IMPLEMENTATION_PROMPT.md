# Yearbits — Exported Results Artwork & Layout Upgrade

## Task and scope

Redesign the **downloadable static GitHub annual recap image** to match `designs/export-target.png`, using the supplied transparent pixel-art assets. The existing result image has too much empty space, equally weighted statistics and an underdeveloped natural environment. The new composition must feel like a collectible, handcrafted Yearbits postcard, with total contributions as the unmistakable hero metric.

This task concerns the exported image and its matching export preview. Do not redesign the live results modal, story player, video export, landing page, GitHub analytics or OAuth flow. Preserve existing export format and preset support; prioritize the square 1080 × 1080 composition shown in `designs/export-current.png`. Do not remove any existing export feature.

## 1. Mandatory references and audit

Read `AGENTS.md`, `docs/profile-wrapped-srs.md`, `docs/srs_implementation_progress.md`, `.agents/skills/yearbits-ui-design/SKILL.md`, and relevant files in `/designs`. Inspect the current export renderer, data contracts, image preview, font loading, asset paths, and download mechanism. Identify whether the exporter uses DOM capture, SVG/Canvas, Next.js ImageResponse/Satori or another backend. Keep the existing reliable renderer where possible. Do not install a new rendering library solely for this visual change.

Copy the supplied target reference into the repository's design references and the eight asset files to an appropriate feature-specific public directory (suggested `public/assets/export/github/`). Reuse existing shared brand assets rather than duplicating the logo. Preserve alpha transparency, original artwork and pixel detail. No screenshot of the reference should be used as the actual exported result: all text, numbers, heatmap cells, avatar and URLs must remain data-driven.

## 2. Art direction and layout

Use a warm cream paper-like background, deep red hero metric, dark warm ink typography, tactile surfaces, and restrained coral, sage green, pale blue and amber semantic metric accents. Brand palette: #EAEBD0, #DA6C6C, #CD5656, #AF3E3E. Derive export-specific semantic tokens from the existing design system; do not scatter literal colors across feature components. Prefer the established Yearbits font family, with a bold, rounded display treatment and clearly readable labels. No unrelated gradients, glassmorphism, glossy 3D icons or generic dashboard styling.

At 1080 × 1080, use this approximate layout as a starting point (adjust to prevent overflow; the supplied reference is authoritative for the visual feel):

| Area | Suggested bounds (x, y, w, h in design pixels) |
|---|---|
| Brand logo | centered, y 20–55 |
| Title | centered, y 65–135 |
| Profile/avatar | x 40, y 150, w 600, h 90 |
| Landscape illustration | right-aligned, y 155–345; behind the content |
| Hero contributions card | x 28, y 260, w 455, h 190 |
| Commits and active days | x 496–1052, y 339–450, two aligned cards |
| Secondary row | x 28–1052, y 462–565, three cards |
| Annual heatmap | x 28, y 581, w 1024, h 195 |
| Highlights | x 28, y 795, w 1024, h 94 |
| Footer garden scene | y 900–1080; cropped only at canvas edges |
| Footer attribution | centered near y 1030; above ground artwork |

Use a fixed design coordinate system scaled uniformly to output resolution, or equivalent deterministic layout. Avoid `justify-between` distributing excess height into blank bands. Maintain 12–20 px section gaps and 28–40 px main outer margins at 1080 px. Artwork may extend to canvas edges but important text must stay within safe margins. In the header, keep a calm cream area behind the profile and title; art must not reduce contrast.

### Hero metric

Make total contributions the largest number on the canvas. Use approximately 105–135 px bold type at 1080 width, with tabular numerals where available, responsive fitting for 5–7 digits or larger values and locale-aware grouping. Label above the value, not beneath a huge gap. Use the illustrated coding emblem beside the number, at roughly 120–155 px wide. The illustration may overlap only the decorative edge, never digits or labels. Deep red text, subtle coral border, dual-interior shadow and restrained warm outer elevation. Give this card about 45% of the content width and clearly more height than the other cards. The supplied `3,704` is example data only.

### Secondary cards

Use two compact cards aligned with the bottom of the hero card (commits and active days), and three cards in a second row (pull requests, longest streak and developer archetype). Keep labels and icons aligned, typography subordinate to contributions, and values readable. Retain the current metric definitions; do not relabel GitHub-recognized commit contributions as all commits unless the data supports that. If merged PRs or issue statistics already exist as additional export metrics, preserve them using a supported expanded preset or carefully fit them without compressing the primary card. Do not invent new metrics for the static visual task. Long archetype or repository strings must wrap or fit without cutting important words. Use existing Lucide icons or export-compatible equivalents, not emoji substitutions. If a renderer cannot support shadcn or Lucide directly, reuse compatible SVG/icon primitives in the export layer only.

### Heatmap

Render actual calendar dates, all seven weekday rows, correct week columns and month labels. Preserve existing UTC year and year-to-date boundaries, missing data and future-day semantics. Use cream-to-coral-to-deep-red contribution intensity. Distinguish zero activity, unknown data and future days with clear legend states where present. Never substitute a decorative random grid. Display the top repository below the heatmap if available; use authorized public information only. Fit the entire calendar into the static image without a scrollbar or cropped cells. Retain coverage information if necessary for accurate interpretation.

### Highlights and footer

Use three evenly sized segments for year consistency, most active weekday and peak commit hour. Keep time-zone labels (including UTC where applicable), and show unavailable/partial metrics honestly. Make icons tactile but visually subordinate. For the footer, layer the garden path, sleeping orange cat, flowers, rocks, lantern and fence. Place the URL/date/credit on a calm readable cream plaque above the artwork. Use the actual configured canonical site URL, not localhost in production. Do not add the example author's identity as hardcoded attribution. Preserve existing product/user attribution logic. Avoid cropping the cat or lantern. Use the separate lantern and cat clusters only if needed; the garden path already contains a lantern, so avoid duplicating it in the same location.

## 3. Asset map

| Asset | Placement |
|---|---|
| `sakura-top-left.png` | upper-left canopy framing the title; left/top anchored |
| `sakura-top-right.png` | upper-right tree, with trunk descending along the header |
| `sunrise-lake.png` | header panorama behind the profile, primarily on the right |
| `contribution-emblem.png` | beside the hero contribution metric |
| `sleeping-cat-garden.png` | lower-left foreground |
| `garden-path.png` | full-width bottom garden band and stepping stones |
| `lantern-garden.png` | lower-right foreground, optional where the path already has a lantern |
| `petal-overlay.png` | sparse accent petals around open cream areas; avoid overlaying data |

All assets are transparent PNGs, trimmed to meaningful bounds with a small margin. Use contain for isolated sprites, and intentional cropping only for edge decorations. Use the footer path as the base, with cat and lantern layered on top where needed. If the full petal overlay feels busy, crop it into a small decorative area or use individual petal shapes from existing assets. Do not stretch images out of proportion. Avoid drawing replacement rectangles or simplistic shapes for complex natural objects. Static PNG exports should freeze artwork at an attractive pose; no moving SVG or audio is required for this task.

## 4. Rendering and component architecture

Keep existing feature boundaries and adapt the following proposed organization to the repository rather than duplicating components:

```text
src/features/<existing-export-feature>/
  components/github-export-composition.tsx
  components/export-artwork.tsx
  components/export-contribution-hero.tsx
  components/export-metric-card.tsx
  components/export-contribution-calendar.tsx
  components/export-highlights.tsx
  config/github-export-layout.ts
  styles/export-tokens.css
  __tests__/github-export.test.ts
public/assets/export/github/
  [eight supplied PNG assets]
```

Use the existing validated analytics snapshot for all values, avatar, time-zone, reporting dates, scope and coverage. Keep layout pure and testable. Reuse semantic tokens, existing approved UI primitives and shadcn components for application-level preview and download controls. For raster/Satori/SVG output, use only rendering primitives supported by the actual export engine, isolated within the export composition, rather than forcing browser-only shadcn behavior into a static renderer. Approximate tactile dual-interior shadows with nested borders/highlights if the renderer does not support inset shadows; avoid changing the application's global styling.

Ensure artwork is decoded and fonts are ready before capture. Use trusted local asset paths or embedded bytes where the server-side renderer requires them. Handle missing avatars and asset failures gracefully; no external asset dependencies or transient network requests should be required to load the supplied artwork. If using Canvas, avoid tainted-canvas failures by handling avatar fetching through the existing trusted mechanism. If using SVG, ensure namespaces, viewBox and image loading are correct. Use explicit dimensions and preserve alpha during composition. Render the final image at the configured pixel dimensions, not the browser viewport size. Keep UI controls and debugging indicators out of the download. If multiple aspect ratios exist, use dedicated layout presets rather than stretching a square image. Keep preview and download visually equivalent for each preset.

Privacy: never add private repository names, private activity or access tokens to a public export or shareable URL without the existing explicit consent and scope controls. Preserve current public/private data isolation.

## 5. Verification and completion

- [ ] Existing renderer and data contract audited; no unrelated rewrites.
- [ ] Eight assets integrated and correctly mapped to the reference.
- [ ] Hero contribution number clearly dominates the design.
- [ ] All required metrics and heatmap use real snapshot values.
- [ ] No large empty gaps, overlapping data, clipping or distorted assets.
- [ ] Transparent image edges render cleanly on cream.
- [ ] Tactile shadows, typography, brand colors and natural art match the reference.
- [ ] Calendar includes correct seven-day rows, date boundaries and legend semantics.
- [ ] Test small and large numbers, long username/repository/archetype, missing avatar, zero values, partial data and year-to-date coverage.
- [ ] Check privacy and canonical URL handling.
- [ ] Verify the actual downloaded PNG at 1080 × 1080 and other existing presets; open output in a normal image viewer, inspect at full size and social-thumbnail size.
- [ ] Preview and exported image agree; no missing fonts, artwork or rendering failures.
- [ ] Run existing lint, typecheck, relevant tests and production build.
- [ ] Compare actual export screenshot against `designs/export-target.png` and include screenshot in PR.
- [ ] Update implementation progress only after each item is verified.

## 6. Git and manual approval

Follow the existing authorized phase and branch rules. If this is an independently authorized export-design enhancement, use a branch such as `enhancement/export-result-artwork` from approved main; otherwise use the currently authorized phase branch. Do not switch phases or create an unauthorized branch. Use small Conventional Commits, for example `feat(export): redesign GitHub recap image with pixel artwork` and `test(export): verify recap image layout and metric coverage`. Do not commit directly to main. Push and raise the appropriate PR after the task/phase is complete and tests pass. Provide changed files, before/after actual exported images, test results, remaining limitations, and PR link. Stop after raising the PR and wait for manual review and explicit authorization before proceeding. Never auto-merge.
