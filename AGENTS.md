<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

## Yearbits — Mandatory UI Design Skill

Before implementing, redesigning, reviewing, or modifying any UI, read and follow these resources:

- `docs/profile-wrapped-srs.md`
- `/designs/` — all relevant visual design references and illustrations.
- `docs/srs_implementation_progress.md`
- `.agents/skills/yearbits-ui-design/SKILL.md`

Treat the Yearbits UI Design Skill as the mandatory design-system specification for every interface.

The skill must be activated whenever a task involves:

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

### Mandatory visual identity

Every component, page, modal, loading state, error state, animation, chart, and future platform experience must maintain the established Yearbits visual identity:

- Nature-inspired environments.
- Cozy, living pixel-art illustrations.
- Cream and red semantic color palette.
- Dual-interior tactile shadows.
- Modern, minimal, and readable interfaces.
- Strict shadcn/ui component usage.
- Feature-wise modular architecture.
- Natural, lightweight animations.
- Complete responsiveness and accessibility.

### Mandatory brand palette

- Cream: `#EAEBD0`
- Soft Coral: `#DA6C6C`
- Muted Red: `#CD5656`
- Deep Red: `#AF3E3E`

All colors must be implemented through existing semantic design tokens (`src/styles/tokens.css` and `@theme inline` in `src/app/globals.css`). Do not introduce hardcoded colors inside feature components.

### Prohibited design patterns

Do not introduce:

- Generic SaaS dashboard designs.
- Unrelated color palettes.
- Excessive gradients.
- Glassmorphism.
- Excessive decorative animations.
- Unnecessary UI libraries.
- Raw HTML elements directly within feature-level or page components.
- Inconsistent shadows, spacing, typography, or border radii.
- Duplicate implementations of existing UI components.
- Artificial loading progress or fabricated analytics.

Use shadcn/ui components and approved shared UI primitives (`src/components/ui/`) for all application interfaces.

### Reusability requirements

Before creating any new component, inspect and reuse existing:

- shadcn/ui components.
- Shared UI primitives (`src/components/ui/`).
- Semantic design tokens (`src/styles/tokens.css`).
- Tactile shadow utilities (`src/styles/tactile.css`).
- Illustration assets (`designs/`).
- Animated SVG assets (`public/assets/home/`).
- Animation configurations (`src/config/motion.ts`, `src/styles/motion.css`).
- Feature-specific hooks and utilities.

Avoid unnecessary abstractions and duplicated components.

### Visual reference requirements

Always inspect the relevant files inside `/designs/` before implementing a matching interface.

Use the supplied visual references when implementing:

- GitHub-only landing page hero (`designs/hero_design.png`, `public/assets/home/hero_bg.svg`).
- GitHub username input and `2026 Yearbits` CTA (`designs/hero_design.png`).
- Centered loading modal (`designs/result_loading_ui_modal.png`, `public/assets/home/yearbits-modal-background.svg`, `public/assets/home/yearbits-modal-developer.svg`).
- Centered results modal (`designs/result_modal.png`).
- Wrapped story experience.
- Shareable summary cards.
- Mobile and tablet layouts.
- Living pixel-art environments (`designs/yearbits-living-world-vector.svg`, `public/assets/home/hero_bg.svg`).

Preserve the established natural atmosphere, including the cherry blossom tree, mountains, lake, developer, laptop, backpack, coffee cup, and ambient environmental animations wherever applicable.

Do not replace existing approved illustrations without explicit authorization.

### Design quality assurance

Before completing any UI-related task, verify the implementation against the Design QA Checklist in:

`.agents/skills/yearbits-ui-design/SKILL.md`

Verify at minimum:

- Visual consistency with design references.
- Correct semantic design tokens.
- Correct tactile shadow treatment.
- Strict shadcn/ui compliance.
- Responsive layouts.
- Keyboard accessibility.
- Reduced-motion support.
- Animation performance.
- Feature-wise modular architecture.
- Component reusability.
- Loading and error state handling.

A UI task must not be marked complete until all applicable checks have passed.

### Documentation hierarchy

Maintain the following responsibilities:

| Resource | Responsibility |
|---|---|
| `AGENTS.md` | Mandatory project-wide agent instructions |
| `docs/profile-wrapped-srs.md` | Product and technical requirements |
| `docs/srs_implementation_progress.md` | Implementation phases, TODOs, and progress |
| `.agents/skills/yearbits-ui-design/SKILL.md` | Detailed UI design and implementation standards |
| `/designs/` | Approved visual references |
| `/public/` | Production-ready illustrations and assets |

If a conflict exists between these resources, report it rather than silently changing established requirements.

### Git and phase workflow

Follow `docs/srs_implementation_progress.md` strictly:

- Work only within the currently authorized phase on its `phase/NN-short-name` branch.
- Never commit directly to protected `main`.
- Create incremental Conventional Commits and respect manual PR review/merge gates before advancing phases.
