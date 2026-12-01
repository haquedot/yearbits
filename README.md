# Yearbits

> One place. Every profile. Your entire year.

Yearbits turns annual activity from digital profiles into personalized, animated, interactive, and shareable year-in-review stories. The initial MVP focuses on **GitHub public-visible activity**, built on a provider-neutral architecture so future platforms can be added cleanly once API access and terms are verified.

## Runtime & Package Manager

- **Node.js:** `24.x` (see [`.nvmrc`](.nvmrc) and `engines` in [`package.json`](package.json))
- **Package manager:** `npm` (`package-lock.json` is the single canonical lockfile)
- **Framework:** Next.js `16.4.6` App Router, React `19.3.1`, strict TypeScript, Tailwind CSS v4, shadcn/ui (`base-nova` preset on `@base-ui/react`), Framer Motion, Zod, Lucide React

## Local Setup

1. Ensure Node `24.x` is active (`nvm use` or equivalent).
2. Install dependencies cleanly:
   ```bash
   npm ci
   ```
3. Copy `.env.example` to `.env.local` if configuring optional server-side variables (never commit populated `.env*` files):
   ```bash
   cp .env.example .env.local
   ```
   Phase 01 foundation tests, lint, typecheck, and build run deterministically without live GitHub or Redis credentials.
4. Start the development server:
   ```bash
   npm run dev
   ```

## Available Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production application |
| `npm run start` | Serve production build |
| `npm run lint` | Run ESLint (includes UI primitive, token, icon, and import boundary rules) |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm run format` | Format TypeScript/TSX files with Prettier |
| `npm run format:check` | Verify Prettier formatting |
| `npm run test:unit` | Run deterministic Vitest unit tests |
| `npm run test:integration` | Run Vitest integration and ESLint boundary tests |
| `npm run test:e2e` | Run Playwright end-to-end and axe-core accessibility tests |

## Project Structure & Documentation

- [Software Requirements Specification](docs/profile-wrapped-srs.md)
- [SRS Implementation Progress Tracker](docs/srs_implementation_progress.md)
- [Architecture & UI Enforcement Guide](docs/architecture.md)

## Contribution & Workflow Rules

Development follows the phase-gated workflow in [`docs/srs_implementation_progress.md`](docs/srs_implementation_progress.md):

1. One active phase per branch (`phase/NN-short-name`) created from updated `main`.
2. Incremental Conventional Commits (`type(scope): imperative description`).
3. Strict adherence to the UI primitive, semantic token, and provider-isolation policies enforced by ESLint and CI.
4. Pull request review, passing CI checks, and explicit owner authorization before advancing to the next phase.
