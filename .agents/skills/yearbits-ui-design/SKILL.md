---
name: yearbits-ui-design
description: Mandatory Yearbits UI design system, visual identity, semantic brand tokens, dual-interior tactile shadows, strict shadcn/ui primitive enforcement, living pixel-art illustration guidelines, animation standards, and Design QA checklist. Activate whenever creating, modifying, or reviewing any Yearbits UI, layout, page, modal, loading/error state, chart, heatmap, story scene, export card, responsiveness, accessibility, or platform experience.
---

# Yearbits UI Design Skill

This file (`.agents/skills/yearbits-ui-design/SKILL.md`) is the canonical UI design and implementation specification for **Yearbits** (*One place. Every profile. Your entire year.*).

## 1. Required Context Before Any UI Change

Before designing, implementing, modifying, or reviewing any interface, inspect and align with:

1. `AGENTS.md` — Project-wide mandatory agent instructions and Next.js framework rules.
2. `docs/profile-wrapped-srs.md` — Product, functional, data-integrity, and non-functional requirements.
3. `docs/srs_implementation_progress.md` — Active authorized phase, branch workflow, and gate rules.
4. `docs/architecture.md` — Feature-first folder layout, import boundaries, and approved UI exceptions.
5. `designs/` — All relevant approved visual design mockups and vector references.
6. `src/styles/` & `src/components/ui/` — Existing semantic tokens, tactile utilities, and sanctioned UI primitives.

If a visual reference in `designs/` conflicts with data-accuracy, scope, or token rules in `docs/profile-wrapped-srs.md`, report the conflict explicitly rather than silently fabricating metrics or violating tokens (see Section 9).

---

## 2. Activation Conditions

Activate and follow this skill whenever a task involves:

- Creating or modifying UI components.
- Implementing pages, layouts, or navigation.
- Designing modals, dialogs, and sheets.
- Implementing loading, success, empty, or error states.
- Creating animations or interactive illustrations.
- Modifying typography, colors, spacing, or shadows.
- Implementing charts, analytics, and wrapped experiences.
- Fixing responsiveness or accessibility.
- Reviewing existing UI implementations.
- Adding support for new platforms.

---

## 3. Visual Identity & Living Environment Atmosphere

Every component, page, modal, loading state, error state, animation, chart, and future platform experience must preserve the established Yearbits visual identity:

- **Nature-inspired cozy pixel-art world:** Warm sunlit cream sky, rolling green mountains, calm reflective lake, blossom/cherry tree with drifting petals, wildflowers, and a developer seated on grass with a red hoodie, backpack (bearing the Yearbits mark), laptop (displaying the Yearbits mark), and steaming coffee mug.
- **Minimal, readable tactile interfaces:** Crisp foreground typography over calm cream surfaces (`#EAEBD0` / `#F5F5E3`) with restrained warm depth and clear hierarchy.
- **Cohesive asset reuse:** Preserve and reuse existing approved illustrations and animated SVGs rather than replacing them without explicit authorization.

### 3.1 Approved Design References & Production Assets

| File | Role | Usage notes |
|---|---|---|
| `designs/hero_design.png` | Landing hero reference | Floating pill navbar, `GitHub Year in Review` pill, `Your GitHub, bit by bit.` headline, recessed username pill + `2026 Yearbits` CTA, 3 feature callouts, lake/blossom artwork |
| `designs/result_loading_ui_modal.png` | Loading modal reference | Centered rounded modal (`yearbits.` mark, title, profile chip, staged checklist, developer vignette, progress bar) — see Section 9 for SRS progress rules |
| `designs/result_modal.png` | Results / summary modal reference | Centered rounded modal (profile header, compact stat tiles, annual heatmap, 3 highlight callouts, `Download Your Yearbits` + `Share` buttons) — see Section 9 for SRS metric/palette rules |
| `designs/hero_bg.svg` / `designs/yearbits-living-world-vector.svg` | Vector world reference | Living pixel-art hero world source references |
| `public/assets/home/hero_bg.svg` | Production animated hero backdrop | Animated SVG (`1672x941`) with `.steam`, `.petal`, `.ripple`, `.sun-glow`, `.cloud`, `.bird-flight`, `.grass`, `.screen-glow`, `@media (prefers-reduced-motion: reduce)`, and `svg[data-paused="true"]` |
| `public/assets/home/yearbits-modal-background.svg` | Production animated modal backdrop | Animated SVG (`970x816`) for modal header sky, mountains, lake, cherry blossom tree, and petals |
| `public/assets/home/yearbits-modal-developer.svg` | Production animated modal vignette | Animated SVG (`405x282`) of the developer, laptop, backpack, steaming coffee mug, and petals |
| `public/assets/logos/logo_icon.png` | Brand logo mark | Yearbits geometric red-square pixel mark; render via `BrandLogo` in `src/components/ui/media.tsx` |

Always render `public/assets/home/hero_bg.svg` and related animated SVGs through approved media primitives (`src/components/ui/media.tsx`) using `unoptimized` on `next/image` (or an approved primitive wrapper) so internal SVG CSS keyframes and `prefers-reduced-motion` rules remain active without exposing raw `<img>` tags in pages or features.

---

## 4. Brand Palette & Semantic Design Tokens

### 4.1 Mandatory Brand Anchors

- **Cream:** `#EAEBD0` (`--brand-cream`)
- **Soft Coral:** `#DA6C6C` (`--brand-coral`)
- **Muted Red:** `#CD5656` (`--brand-red`)
- **Deep Red:** `#AF3E3E` (`--brand-deep-red`)

### 4.2 Token Rules (`src/styles/tokens.css` & `src/app/globals.css`)

- All colors in application UI must reference semantic Tailwind tokens mapped via `@theme inline` in `src/app/globals.css` (`bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `bg-primary`, `text-primary-foreground`, `bg-secondary`, `bg-muted`, `text-muted-foreground`, `bg-accent`, `text-accent-foreground`, `bg-destructive`, `border-border`, `border-input`, `ring-ring`, `bg-heatmap-0..4`, `bg-heatmap-unknown`, `bg-heatmap-future`, `text-status-*`, `bg-chart-1..5`).
- **Never** write hardcoded hex (`#...`), `rgb(...)`, `rgba(...)`, `hsl(...)`, `oklch(...)`, or Tailwind arbitrary color classes (`bg-[#...]`, `text-[#...]`) in `src/app/**`, `src/features/**`, or `src/components/**`.
- **Contrast discipline:**
  - Use `--primary` (`#AF3E3E`) with `#FFFFFF` foreground (`>= 4.5:1` contrast) for primary interactive actions and readable brand emphasis.
  - Avoid placing small white or dark text over mid-tone `--brand-coral` (`#DA6C6C`) or `--brand-red` (`#CD5656`), which fail WCAG AA `4.5:1` for normal text.
  - Keep `--muted-foreground` (`#4A473B` in light mode, `#C6B9AD` in dark mode) at `>= 4.5:1` against `--background`, `--card`, and `--muted`; never dim entire cards with low opacity (`opacity-80`) if it drops muted text below `4.5:1`.
  - Support accessible `.dark` variants derived from the brand palette when theme switching is enabled.

---

## 5. Tactile Shadow, Radius, Spacing & Typography System

### 5.1 Tactile Shadow Utilities (`src/styles/tactile.css`)

Use the centralized dual-interior light/dark shadow utilities rather than ad-hoc `box-shadow` values:

- `shadow-tactile` — Elevated cards, floating pill header, modals (`inset 0 1px 1px var(--shadow-light), inset 0 -2px 2px var(--shadow-dark), 0 2px 5px var(--shadow-elevation)`).
- `shadow-tactile-sm` — Subtle raised secondary/outline buttons, active nav pills, compact surfaces.
- `shadow-tactile-inset` — Recessed inputs, select triggers, tab lists, pressed toggles (`inset 0 2px 3px var(--shadow-dark), inset 0 -1px 1px var(--shadow-light)`).
- `shadow-tactile-primary` — Primary deep-red CTA buttons (`inset 0 1px 1px var(--shadow-brand-light), inset 0 -2px 2px var(--shadow-brand-dark), 0 2px 5px var(--shadow-elevation)`).
- `shadow-tactile-flat` — Disabled controls, ghost buttons, link buttons (`box-shadow: none`).
- `tactile-interactive` — Smooth 160ms hover/active feedback with subtle `translateY(1px)` press when enabled (automatically disabled under `prefers-reduced-motion: reduce`).

### 5.2 Control States

- **Default:** Raised (`shadow-tactile-primary` / `shadow-tactile-sm`) for actions; recessed (`shadow-tactile-inset`) for inputs/selects/tab tracks.
- **Hover:** Subtle tonal shift without jarring scale jumps.
- **Active / Pressed:** `shadow-tactile-inset` + `<= 1px` downward press.
- **Focus:** Clear `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50` outline independent of tactile shadows; never clip focus rings with `overflow-hidden` on focusable wrappers.
- **Disabled:** `disabled:opacity-50` or `disabled:opacity-60` with `shadow-tactile-flat` and `cursor-not-allowed`.
- **Error:** `aria-invalid:border-destructive` and `aria-invalid:ring-destructive/20` paired with accessible `FieldError` / `Alert`.

### 5.3 Radius, Spacing & Typography

- **Spacing:** Follow the 4px spacing grid (`gap-1`, `gap-2`, `gap-3`, `gap-4`, `gap-6`, `gap-8`, `gap-12`).
- **Radius:** Stick to the token scale (`rounded-lg` / `rounded-xl` / `rounded-2xl` / `rounded-3xl` / `rounded-full` for pills).
- **Fonts:** `Geist` (`--font-sans`) for headings/body and `Geist_Mono` (`--font-mono`) for code/tokens/technical identifiers, loaded via `next/font` in `src/app/layout.tsx`.
- **Numerals:** Use `tabular-nums` (`tabular` prop on `Heading`/`Text`) for counters, metrics, dates, and stats.

---

## 6. Strict shadcn/ui & Sanctioned Primitives Policy

### 6.1 Enforcement Rules

- All feature, layout, and page UI must compose official shadcn/ui components (`base-nova` preset on `@base-ui/react`) and sanctioned primitives under `src/components/ui/`.
- **Zero raw intrinsic HTML or SVG JSX tags** (`div`, `span`, `p`, `h1`–`h6`, `a`, `button`, `input`, `img`, `svg`, `section`, `header`, `footer`, `nav`, `main`, `ul`, `li`, etc.) in `src/app/**`, `src/features/**`, or `src/components/layout/**`.
- **Zero direct `motion.*` elements** (`motion.div`, `motion.span`, etc.) outside `src/components/ui/`.
- **Icons:** Only `lucide-react` is permitted (`GitBranch`, `Code2`, `Briefcase`, `MessageSquare`, `Camera`, `Sparkles`, etc. — note `lucide-react` v1 omits brand `Github`, so use `PlatformIcon` or `GitBranch`).
- **Composition:** Use `AppLink` (`next/link`) for navigation; never nest `<button>` inside `<a>` or `<a>` inside `<button>`.

### 6.2 Existing Sanctioned Primitives (`src/components/ui/`)

Inspect and reuse before building anything new:

- **Layout & Structure:** `Container`, `Surface` (`as="div" | "section" | "main" | "header" | "footer" | "nav" | "article" | "aside"`), `Stack`, `Flex`, `Grid`, `Separator`.
- **Typography & Links:** `Heading` (`level={1..6}`), `Text` (`as="p" | "span" | "strong" | "em" | "small" | "kbd" | "code" | "div"`), `AppLink`.
- **Media, Icons & Motion:** `BrandLogo`, `HeroSceneMedia`, `PlatformIcon`, `MotionBox`.
- **Data & Feedback:** `Heatmap` (ARIA `grid` -> `row` -> `gridcell` with `0..4`, `unknown`, and `future` states + text summary), `ChartContainer` / `ChartTooltip` / `ChartLegend` (Recharts), `Card`, `Badge`, `Avatar`, `Alert`, `Progress`, `Skeleton`, `Spinner`, `Sonner` (`Toaster`).
- **Inputs & Overlays:** `Button`, `Input`, `InputGroup`, `Textarea`, `Label`, `Field`, `Select`, `Tabs`, `Toggle`, `ToggleGroup`, `Dialog`, `Sheet`, `DropdownMenu`, `NavigationMenu`, `Tooltip`.

### 6.3 Approved Narrow ESLint Exceptions

Only these locations may contain raw DOM/SVG markup or static color constants (configured in `eslint.config.mjs`):

1. `src/app/layout.tsx` — Root `<html>` and `<body>`.
2. `src/components/ui/**` — Internal implementations of sanctioned primitives and shadcn registry components.
3. `src/components/ui/chart.tsx` — Vendor-generated Recharts SVG stroke selector overrides.
4. `src/features/sharing/server/render-image*.tsx` (Phase 04) — Non-interactive server-only `ImageResponse` static PNG export templates.

---

## 7. Motion & Accessibility Standards

### 7.1 Motion (`src/config/motion.ts`, `MotionProvider`, `MotionBox`)

- Root layout wraps the tree in `<MotionConfig reducedMotion="user">` (`src/components/providers/motion-provider.tsx`).
- Standard presets:
  - Scene/element transitions: `250ms–450ms` with `[0.22, 1, 0.36, 1]` easing.
  - Stagger intervals: `50ms–90ms` (default `70ms`).
  - Number counters: `<= 1.2s`.
  - Story autoplay (after explicit Start): `6s–8s` (default `7s`).
- **Reduced motion:** Must render final static values immediately, skip transform animations, pause animated SVG illustrations via `@media (prefers-reduced-motion: reduce)` / `data-paused="true"`, and disable story autoplay by default.
- Essential information must never depend on animation completing.

### 7.2 Accessibility & Responsiveness (WCAG 2.2 AA)

- **Viewports:** Mobile-first from `320px` and `360px` up through `768px`, `1440px`, and short landscape viewports with **zero unintended horizontal overflow** (`scrollWidth <= clientWidth`). Intentional wide grids/charts (e.g. full-year heatmap) must scroll inside their own accessible `overflow-x-auto` region.
- **Landmarks & Headings:** One semantic `<main>`, `<header>`, `<footer>`, `<nav>`, and sequential heading levels (`h1` -> `h2` -> `h3`).
- **Keyboard & Screen Readers:** Full Tab navigation, visible focus rings, Escape closes modals/menus/sheets, arrow/space story controls guarded when typing in inputs, ARIA labels on icon buttons/selects/inputs, and text alternatives for every chart and heatmap.

---

## 8. Feature-Wise Modular Architecture

Follow `src/features/*` vertical slices and strict import boundaries:

- `src/app/` — Thin routing, layouts, metadata, and server/client composition only.
- `src/features/landing/` — Home hero, platform showcase, FAQ, and landing sections.
- `src/features/wrapped/` — Provider-neutral contracts, Zod schemas, client-safe `platforms.ts` registry, server-only `providers.server.ts`, and `generate-recap.ts`.
- `src/features/github/` — GitHub vertical slice (API, domain normalization, pure analytics, scenes).
- `src/features/story-player/` — Provider-neutral story playback hooks and generic scene renderers (`hero`, `metric`, `chart`, `heatmap`, `breakdown`, `message`, `summary`).
- `src/features/sharing/` — Summary views, canonical share actions, and static `ImageResponse` PNG export.
- **Boundaries:**
  - Concrete providers cannot import each other.
  - `wrapped` core and `story-player` cannot import concrete providers (`github`, etc.).
  - Client components/hooks cannot import `*.server.ts`, `src/lib/server/*`, or `src/features/*/server/*`.

---

## 9. Visual Reference vs. SRS Reconciliation Rules

Visual mockups in `designs/` establish layout, atmosphere, and tactile feel, while `docs/profile-wrapped-srs.md` governs factual data integrity and scope:

1. **Loading modal (`designs/result_loading_ui_modal.png`):**
   - **Follow:** Centered tactile modal over blurred living world, `yearbits.` header, `yearbits-modal-background.svg`, `yearbits-modal-developer.svg`, profile identity row, and stage checklist.
   - **SRS rule:** Reflect real execution stages with indeterminate spinners/skeletons rather than fabricated completion percentages (do not show fake `"52%"` progress). Do not list repository fetching as a blocking core step unless optional P1 enrichment (`FR-015`) is enabled.
2. **Results / summary modal (`designs/result_modal.png`):**
   - **Follow:** Centered tactile card/modal structure, profile identity + tenure, compact metric tiles, full-year heatmap, highlight callouts, and `Download` + `Share` tactile pill buttons.
   - **SRS rule:** Only display verified metrics defined in SRS §4.3 (annual contributions, commits, PRs opened, issues, PR reviews, repo contributions, active days, streaks, consistency when covered, monthly activity, busiest month/day, favorite weekday, and clearly labeled optional P1 repo/language spotlights if implemented). **Never** fabricate `Stars`, `Forks`, global percentiles (`Top 5%`), or prior-year comparisons (`+62% vs. last year`) without verified historical data.
   - **Palette rule:** Render the heatmap and charts using the Yearbits semantic brand tokens (`--heatmap-0..4`, `--heatmap-unknown`, `--heatmap-future`, `--chart-1..5`), not unrelated green palettes or hardcoded colors.
3. **Platform availability:** Only **GitHub** is enabled in the MVP; `LeetCode`, `LinkedIn`, `X`, and `Instagram` must stay clearly marked `Coming Soon` and disabled until verified.

---

## 10. Prohibited Design Patterns

Never introduce:

- Generic SaaS dashboard templates, dark-blue/purple neon themes, or unrelated color palettes.
- Excessive multi-stop gradients or heavy glassmorphism (`backdrop-blur` frosted cards everywhere).
- Gratuitous or continuous decorative animations outside the approved subtle living-world SVGs and motion presets.
- Unapproved UI, icon, or animation libraries (no Chakra, MUI, AntD, `react-icons`, `@heroicons/*`, etc.).
- Raw HTML tags or `motion.*` elements inside pages, layouts, or feature components.
- Inconsistent shadows, arbitrary spacing, non-token radii, or duplicated UI components.
- Artificial loading percentages, placeholder production data disguised as real user stats, or fabricated analytics.

---

## 11. Design QA Checklist

Verify every applicable item before completing any UI-related task:

- [ ] **Visual consistency:** Matches relevant `/designs/` references and preserves the cozy cream/red living pixel-art atmosphere and existing illustrations.
- [ ] **Semantic tokens:** Zero hardcoded hex/rgb/hsl/oklch or arbitrary Tailwind color classes; contrast meets WCAG 2.2 AA (`>= 4.5:1` normal text, `>= 3:1` large text & UI focus/graphics) in both light and dark modes (if dark mode active).
- [ ] **Tactile shadows:** Uses `shadow-tactile*` utilities consistently across raised buttons, inset inputs/selects/tabs, cards, modals, and flat disabled states.
- [ ] **Strict shadcn/ui compliance:** Uses official shadcn/ui components, `lucide-react` icons, and sanctioned primitives under `src/components/ui/` with zero raw JSX or `motion.*` violations.
- [ ] **Responsiveness:** Verified with zero unintended horizontal overflow across `320px`, `360px`, `768px`, `1440px`, and short landscape viewports.
- [ ] **Keyboard & screen reader accessibility:** Semantic headings/landmarks, Tab order, visible non-clipped focus rings, Escape handling, ARIA labels, and accessible text/table alternatives for charts and heatmaps.
- [ ] **Reduced motion & animation performance:** Honors `MotionConfig reducedMotion="user"` and SVG `prefers-reduced-motion: reduce`; transitions stay within `250–450ms`; essential content never depends on animation.
- [ ] **Modular architecture & reusability:** Reuses existing primitives, tokens, hooks, and assets; respects `src/features/*` import and server-only boundaries.
- [ ] **Truthful states:** Loading, empty, zero-activity, partial-coverage, pre-account, and distinct error/retry states implemented honestly without fake percentages or fabricated metrics.
- [ ] **Automated checks:** `npm run lint`, `npm run typecheck`, relevant Vitest unit/integration tests, `npm run build`, and Playwright + axe-core checks pass on the latest changes.
