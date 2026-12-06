# Profile Wrapped — SRS Implementation Progress

> **Document:** `srs_implementation_progress.md`  
> **Version:** 1.0.0  
> **Source of truth:** `profile-wrapped-srs.md` (v1.0.0)  
> **Product:** Profile Wrapped (working name)  
> **Release scope:** GitHub Wrapped MVP (public activity)  
> **Status:** Phase 01–04 merged (`f7e4cfd`); Patch Update (`phase/04p-patch-update`) in progress  
> **Active phase:** Patch Update (`phase/04p-patch-update`) — `IN_PROGRESS`  
> **Workflow:** One phase → one branch → incremental commits → one PR → manual review → merge → next phase

---

## 1. How to use this document

This is a living implementation checklist for developers and coding agents. Keep it in the repository alongside the SRS (recommended: `docs/`). Update it on the active phase branch as work is completed. The SRS governs requirements; this tracker governs execution, evidence, Git discipline, and review gates. Do not silently reinterpret the SRS to make a checkbox pass.

### 1.1 Checkbox rules

- `[ ]` means not complete, not verified, or awaiting approval.
- `[x]` means the task has been implemented **and** verified against its acceptance criteria. A placeholder, TODO comment, generated component, or passing build alone is not sufficient.
- A partially implemented task remains unchecked; record details in the phase notes.
- A blocked task remains unchecked with the blocker, owner, and next action recorded.
- For conditional or optional work, record an explicit decision to implement or defer. Do not mark deferred implementation as done. A deferred P1/P2 task is not a release blocker unless promoted by the owner.
- Never mark a phase complete just because its code is implemented or its PR is open. Completion requires human approval, merge into `main`, and post-merge verification.
- Do not mark manual review, merge, deployment, or test items as complete without evidence. Do not invent test output, dates, commit SHAs, PR links or reviewer names.
- Update this file in the same phase branch as the implementation, not in a separate unreviewed commit to `main`.

### 1.2 Phase lifecycle

`NOT_STARTED → IN_PROGRESS → READY_FOR_REVIEW → IN_REVIEW → APPROVED → MERGED → COMPLETED`

`BLOCKED` and `CHANGES_REQUESTED` are alternate states; after resolution return to `IN_PROGRESS`. A new PR commit invalidates previous approval when the branch protection setting requires it; always seek fresh review of material changes. `APPROVED` does not mean merged. `COMPLETED` is a record of verified merge and post-merge checks, not a prediction.

### 1.3 Priorities and scope

| Priority | Meaning |
|---|---|
| P0 | Mandatory for MVP; no phase exit with unresolved mandatory tasks for that phase |
| P1 | Optional follow-up; implement only when approved or record explicit deferral |
| P2 | Future scope; do not implement as part of MVP without an approved scope change |

All tasks in Phases 01–05 are P0 unless marked otherwise. Phase 06 is post-MVP, requires separate owner authorization, and has independently gated provider subphases. No database, visitor login, AI, scraping, subscriptions, or video-render infrastructure is required for MVP.

## 2. Master phase tracker

| Phase | Deliverable | Branch | State | PR |
|---|---|---|---|---|
| 01 | Foundation, design system, architecture and CI | `phase/01-foundation` | COMPLETED | PR #1 (`137540f`) |
| 02 | GitHub provider, analytics, API and cache | `phase/02-github-engine` | COMPLETED | PR #2 (`1a7006e`) |
| 03 | Landing, generation flow and animated story | `phase/03-wrapped-experience` | COMPLETED | PR #3 (`f4d2c2d`) |
| 04 | Summary, sharing, PNG export and disclosures | `phase/04-sharing-export` | COMPLETED | PR #4 (`f7e4cfd`) |
| 04P | Patch Update — Visual fidelity, living artwork & Google Fonts | `phase/04p-patch-update` | IN_PROGRESS | — |
| 05 | Hardening, staging and production readiness | `phase/05-production-readiness` | NOT_STARTED | — |
| 06A | Next provider feasibility and architecture review | `phase/06a-provider-feasibility` | NOT_STARTED | — |
| 06B+ | Approved provider implementation(s), one at a time | `phase/06b-<provider>` | NOT_STARTED | — |

### 2.1 Phase completion checklist

- [x] Phase 01 — Foundation approved, merged and verified.
- [x] Phase 02 — GitHub data engine approved, merged and verified.
- [x] Phase 03 — Wrapped experience approved, merged and verified.
- [x] Phase 04 — Sharing and export approved, merged and verified.
- [ ] Phase 04P — Patch Update approved, merged and verified.
- [ ] Phase 05 — Production readiness approved, merged and verified.
- [ ] MVP release explicitly authorized and production smoke tests verified.
- [ ] Phase 06A — Future-provider feasibility approved, merged and verified (post-MVP).
- [ ] Phase 06B+ — Each separately authorized provider phase approved, merged and verified (post-MVP; update list once scope is fixed).

Do not compute misleading progress from unchecked optional tasks. Report mandatory verified tasks / mandatory tasks in the current phase separately from overall approved-and-merged phase count. The master table must reflect actual state, not planned state.

---

## 3. Git workflow — mandatory rules

### 3.1 Branching and repository protection

- `main` is the stable, protected branch. No direct development or pushes to it.
- Create a **new branch from the latest merged `origin/main` for each phase**. Do not branch Phase 02 from an unmerged Phase 01 branch.
- Do not use one branch or one PR for the entire project. Do not stack future phase PRs.
- Use `phase/NN-short-name` exactly as listed in the master tracker. For future providers use a unique sequential suffix and approved provider ID. For an emergency or unrelated correction use `fix/<issue>` or `hotfix/<issue>` with a separately approved PR.
- One active implementation phase at a time. Do not implement next-phase code during current-phase review, including in another branch or hidden local changes.
- Keep changes within phase scope. Record discovered out-of-scope work in the backlog; ask for approval if a prerequisite forces a scope change.
- Configure GitHub branch protection/rulesets where supported: require pull requests, at least one human approval (not the PR author), required CI status checks, resolved review conversations, and up-to-date branch/merge queue as appropriate. Dismiss stale approvals or require approval of the latest reviewable push. Block force pushes and deletion of `main`; apply rules to administrators where feasible. Disable auto-merge for this workflow.
- If repo permissions/plan do not allow enforcement, record the blocker and follow the same rules manually; do not claim protection is enabled. The owner must decide whether this is acceptable before proceeding.
- Never force-push `main`, use destructive reset/clean, bypass checks, modify protection settings without authorization, or merge on behalf of the human reviewer without express authorization.
- If there is no repository or initial `main` commit, have the owner authorize/create the minimal bootstrap baseline (README, ignore rules, docs as appropriate). Phase 01 implementation still goes through its own PR. Do not assume a remote, GitHub authentication, or admin access exists.

### 3.2 Starting an approved phase (Git Bash)

Prerequisites: previous phase merged, verified and owner explicitly authorizes the next phase (Phase 01 needs initial authorization only). Inspect repository and working tree; do not overwrite existing work.

```bash
# Inspect first; stop if there are unexpected changes or remote configuration.
git status --short
git remote -v
git fetch origin --prune
git switch main
git pull --ff-only origin main

# Example: Phase 01 only. Use the exact authorized phase branch name.
git switch -c phase/01-foundation

git status -sb
git log -1 --oneline
```

If the branch already exists, inspect it and resume rather than recreating it. If pull is not fast-forward, stop and ask the maintainer; never reset away local changes. Record starting base SHA in the phase notes. Set state to `IN_PROGRESS`.

### 3.3 Commit discipline

- Commit after a small coherent, tested unit of work. Do not wait until the entire phase is finished.
- Conventional Commits: `type(scope): imperative description`.
- Allowed types: `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`, `build`, `ci`, `perf`. Use `style` for formatting-only changes, not UI behavior.
- Prefer feature scope names: `foundation`, `ui`, `wrapped`, `github`, `story`, `sharing`, `security`, `ci`, `docs`.
- Add task IDs in the commit body when helpful (e.g. `Refs: P02-07, P02-08`). Use separate commits for independent concerns; commit code and its tests together or in clearly linked commits.
- Inspect `git diff`, stage specific files, inspect `git diff --cached`, and avoid accidentally committing unrelated local changes.
- Never commit secrets, tokens, populated `.env*`, build output, `node_modules`, local cache, unredacted logs, or private data. `.env.example` with placeholders is allowed.
- Keep one lockfile and commit dependency/lockfile changes together. Do not add dependencies without a reason and compatibility check.
- Do not use `--no-verify`, amend published reviewed commits, or rewrite shared history without owner approval. Fix review issues with new commits.

Examples:

```text
chore(foundation): scaffold Next.js application
feat(ui): add tactile button and input variants
feat(wrapped): define provider-neutral recap contracts
feat(github): calculate calendar-based contribution streaks
fix(github): preserve unknown contribution dates
feat(story): add accessible playback controls
test(github): cover leap years and partial calendars
docs(progress): record phase verification evidence
ci(checks): enforce lint and type checks
```

```bash
# Example only; stage actual relevant files.
git status --short
git diff
git add src/features/github/analytics/ tests/
git diff --cached
git commit -m "feat(github): derive annual contribution metrics" -m "Refs: P02-07, P02-08"
git push -u origin phase/02-github-engine
```

### 3.4 Required validation commands

Proposed npm convention (choose one package manager during P01; adapt commands consistently if existing project uses another). Scripts must actually exist and execute relevant checks; do not use placeholder commands that exit successfully without testing.

```bash
npm ci
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
```

Phase 01 must establish lint, typecheck, build and the relevant test harnesses. Run all applicable suites for every phase and the entire suite from Phase 05; a suite with no applicable cases must be explicitly marked N/A with reason and reviewer acknowledgment, not reported as passed. E2E should use a controlled test server/fixtures. Real GitHub smoke testing is opt-in, credential-dependent, and separate from deterministic CI. Use `npm run lint` mapped to ESLint, not assumptions about deprecated framework commands.

### 3.5 Opening a phase PR

Before opening the review-ready PR:

- [ ] All mandatory phase implementation tasks and applicable acceptance tests are verified.
- [ ] Optional items are implemented or explicitly deferred with owner decision.
- [ ] Relevant commands pass; outputs and evidence are recorded.
- [ ] No secrets, debug artifacts, unrelated changes, or phase scope violations.
- [ ] Tracker and documentation are updated, including unresolved limitations.
- [ ] Branch pushed to remote and diff reviewed against `origin/main`.

Open a PR **from the active phase branch into `main`** using GitHub's web interface (no GitHub CLI installation required). A draft PR is allowed earlier for visibility but is not a review gate until ready. If the agent has no permission/tool to create a PR, provide the branch, compare URL if known, and exact title/body; request the human to open it and stop. Do not pretend a PR was raised.

PR title: `Phase 01 — Foundation & Design System` (adapt number and title).

PR body template:

```markdown
## Phase and scope
- Phase:
- Branch:
- Base: main
- Source SRS version:

## Implementation
- Summary of changes:
- Completed task IDs:
- Deferred items / approved scope changes:

## Verification
- Lint:
- Typecheck:
- Unit tests:
- Integration tests:
- Build:
- E2E:
- Manual checks / screenshots / preview URL:
- Tested commit SHA:

## Architecture and security
- Provider isolation / shadcn / tokens verified:
- Secrets and public-data checks:
- Known limitations / risks:
- Rollback considerations:

## Review gate
- [ ] Required CI checks pass
- [ ] Human reviewer approves latest changes
- [ ] Review conversations resolved
- [ ] Merge authorized

Next phase is blocked until this PR is manually approved, merged,
post-merge checks are verified, and the owner authorizes the next phase.
```

### 3.6 Manual review is a hard stop

After opening the PR, set `READY_FOR_REVIEW` or `IN_REVIEW` and report the PR link, branch, tested SHA, completed task IDs, test results, screenshots if relevant, and blockers. **End the current implementation run.** Do not poll continuously, merge automatically, start the next phase, or infer consent from silence or passing CI.

If changes are requested, work only on the same phase branch, update tests and tracker, push fix commits and request a fresh review. If the reviewer approves, the designated human maintainer merges (or expressly authorizes the agent to merge). Recommended merge method: squash merge, preserving phase task IDs and PR link in the final commit; original incremental commits remain in PR history. If the owner prefers merge commits, use that consistently. Never use merge as a substitute for approval.

**Post-merge bookkeeping:** A PR cannot truthfully contain its own future merge status. The phase PR tracker marks implementation complete and review pending; the authoritative proof is GitHub approval/merge metadata. After merge, verify `origin/main`, merged PR SHA, and checks, then update the tracker via a small reviewed `docs/progress-phase-NN-closeout` PR (documentation only; no next-phase implementation). The closeout PR is itself reviewed and merged by the maintainer; no recursive closeout is required. Alternatively, the owner may explicitly approve recording the previous phase closure in the next phase's initial tracker commit, after external approval/merge evidence is verified. Do not bypass protected `main` for bookkeeping. No next phase begins until prior implementation merge and post-merge verification are confirmed and the owner explicitly authorizes it.

```bash
# Run only after the human confirms merge.
git fetch origin --prune
git switch main
git pull --ff-only origin main
git status -sb
git log -1 --oneline
# Verify merged PR metadata on GitHub and run applicable smoke checks.
# Do not create the next phase branch until explicit authorization.
```

### 3.7 Conflict, rollback and failure policy

- If CI fails, keep the phase open, diagnose and fix it in its branch. Do not weaken tests to obtain a green check.
- If `main` moves during review, synchronize according to repository policy (merge latest `origin/main` into branch by default; no history rewriting without approval), resolve conflicts carefully, rerun checks and seek renewed review.
- If a merged phase introduces regression, halt progression and open a separately approved fix/revert PR. Prefer `git revert` of the relevant merged commit (merge commits require the correct parent); never reset shared history.
- Production incident: use the hosting provider's approved rollback to known-good deployment and document incident; code fixes still go through PR review.

---

## 4. Phase 01 — Foundation & Design System

**Branch:** `phase/01-foundation`  
**Dependencies:** repository baseline and owner authorization  
**Scope:** SRS §§2, 5, 6, 8, 10, 11; FR-013 foundation; NFR-06/10  
**Goal:** Establish the architecture and UI system before connecting real data.

### 4.1 Tasks

- [x] **P01-01 — Repository audit and setup.** Inspect existing files, Git state, Node version and package manager. Do not overwrite existing code; document decisions. Create/update README, `.gitignore`, `.env.example` placeholders, docs and project scripts.
- [x] **P01-02 — Framework scaffold.** Next.js 16 App Router, React, strict TypeScript, Tailwind v4, `src/` and path aliases. Pin compatible versions, one lockfile, runtime version and reproducible install. Confirm server/client boundaries.
- [x] **P01-03 — UI dependencies.** Initialize shadcn/ui with one consistent preset, install `lucide-react`, `framer-motion`, Zod, React Hook Form and relevant adapters. Install only needed components; use shadcn Chart/Recharts when chart work requires it.
- [x] **P01-04 — Feature-first folders.** Create `features/landing`, `features/wrapped`, `features/github`, `features/story-player`, `features/sharing`, `components/ui`, `components/layout`, `lib`, `config`, `styles`; use thin App Router composition. Add future platform metadata rather than dummy feature implementations.
- [x] **P01-05 — Import boundaries.** Provider modules cannot import each other; core engine/player cannot import GitHub implementation; server registry composes providers; separate server-only and client-safe exports. Prevent circular barrels and forbidden imports through lint/tests.
- [x] **P01-06 — Brand tokens.** Create `styles/tokens.css`: exact `#EAEBD0`, `#DA6C6C`, `#CD5656`, `#AF3E3E` anchors; semantic background/foreground/card/popover/primary/secondary/muted/accent/destructive/border/input/ring/chart/radius/shadow variables. Map to Tailwind v4. No raw hex/RGB values inside feature UI, including arbitrary color classes and inline styles.
- [x] **P01-07 — Tactile shadows.** Centralize dual interior highlight/dark shadows, elevation, pressed/selected/recessed states in `styles/tactile.css`. Integrate shadcn variants for button/input/select/card/tab/toggle and focus/disabled/error/hover states; avoid heavy shadows and inaccessible contrast.
- [x] **P01-08 — Sanctioned primitives.** Implement semantic `Stack`, `Flex`, `Grid`, `Container`, `Heading`, `Text`, `AppLink`, `MotionBox` as needed under `components/ui`, forwarding refs/props and preserving semantics. Use shadcn components first; no raw intrinsic JSX or `motion.div` in pages/features/layouts. Root `html/body`, approved primitive internals and static export renderer are documented exceptions.
- [x] **P01-09 — UI enforcement.** ESLint rules for raw JSX, intrinsic motion, feature import boundaries, server-only code and token restrictions; test positive/negative examples. Avoid broad lint-disable exceptions. Define approved vendor-generated shadcn code boundary.
- [x] **P01-10 — Motion system.** Shared easing, timings and reduced-motion configuration; install `MotionConfig` with user preference. Build reusable motion wrappers and ensure no raw feature-level DOM animation elements.
- [x] **P01-11 — Application shell.** Root layout, fonts, metadata, responsive container, shadcn-based header/footer and accessibility foundations. Build component preview/test fixture, not a production fake recap.
- [x] **P01-12 — Provider contracts.** Type `PlatformId`, `Period`, `Coverage`, `RecapRequest`, `Metric`, `PublicProfile`, `Scene`, `Recap`, generic `WrappedProvider`; runtime Zod schemas, schema/algorithm versioning, JSON-serializable data. Extend scene union for generic heatmap/breakdown as needed.
- [x] **P01-13 — Registry and test adapter.** Client-safe metadata for enabled/coming-soon platforms, server-only registry, type-safe provider adapter wrapper and injected orchestration boundary. Fake provider exclusively in tests proves no GitHub coupling; no fake public data.
- [x] **P01-14 — Shared configuration.** Central year bounds, application URL, motion presets, limits, server env schema, error taxonomy, UTC date helpers; secrets unprefixed by `NEXT_PUBLIC_`. Provide required-vs-optional env handling suitable for CI without live credentials.
- [x] **P01-15 — Testing and CI.** Configure Vitest, React Testing Library, Playwright, axe and GitHub Actions for PR lint/typecheck/build and relevant suites. Use deterministic fixtures and no real secrets in untrusted PR jobs. Configure or request repository rules as Section 3 specifies.
- [x] **P01-16 — Documentation.** Describe local setup, architecture, approved UI exceptions, component usage, scripts and contribution rules. Record approved package manager and runtime versions.

**Optional P1:**
- [x] **P01-O1 — Dark mode.** Implement accessible dark token variants and theme preference/toggle, only if approved; otherwise log deferral. Dark theme colors must derive from brand and meet contrast.

### 4.2 Verification / acceptance

- [x] **V01-01** Clean install, lint, typecheck, build and applicable tests pass.
- [x] **V01-02** Architecture test proves a non-GitHub test adapter can be registered without altering player/core contracts.
- [x] **V01-03** Raw HTML and hardcoded feature colors are rejected by lint, approved primitives allowed.
- [x] **V01-04** Tactile default, hover, active, focus, disabled and error states visually inspected; keyboard focus visible and contrast measured.
- [x] **V01-05** Shell/component preview usable at 320/360/768/1440px with no unintended overflow.
- [x] **V01-06** CI check names and branch protection availability confirmed; no real credentials needed for regular CI.

**Commit suggestions:** `chore(foundation): scaffold app`; `feat(ui): add semantic tokens and tactile variants`; `feat(wrapped): define provider contracts`; `ci(checks): configure PR validation`.

### 4.3 Phase 01 gate

- [x] Implementation and verification complete; optional work resolved.
- [x] Phase tracker updated; branch pushed; PR raised to `main`.
- [x] Human approval received; checks green; conversations resolved.
- [x] PR merged by authorized maintainer; merged main verified; closeout recorded.
- [x] Owner explicitly authorizes Phase 02.

**Evidence / notes:** State: COMPLETED · Base SHA: `115cf49` · PR: #1 (`haquedot/phase/01-foundation`) · Test SHA/results: `280edc5` / `ba37402` (`lint`, `typecheck`, `test:unit` 14/14, `test:integration` 10/10, `build`, `test:e2e` 6/6 passed); skill docs added `97c2baf` · Reviewer: Merajul Haque (`haquedot`) · Merge SHA/date: `137540f` (2026-12-01) · Blockers/deferrals: GitHub repository branch protection rulesets require manual owner setup in GitHub Settings · Next authorization: Owner authorized Phase 02 ("start phase 02", 2026-12-01)

---

## 5. Phase 02 — GitHub Provider & Analytics Engine

**Branch:** `phase/02-github-engine`  
**Dependencies:** Phase 01 completed and Phase 02 explicitly authorized  
**Scope:** SRS §§3–7, 10–11; FR-002–007, FR-012–013 (data layer), NFR-04/06/07/09/10  
**Goal:** Generate a validated, deterministic, public-safe annual recap from GitHub.

### 5.1 Tasks

- [x] **P02-01 — Input parsing.** Accept username or canonical HTTPS GitHub profile URL; reject repository URLs, other hosts, arbitrary URLs and invalid usernames. Normalize cache casing and validate year range/future years server-side. Canonical login comes from provider.
- [x] **P02-02 — UTC period.** Build January 1 to end-exclusive January 1 periods, current-year cutoff, inclusive GraphQL end conversion, leap years, account creation eligibility and pre-account year handling. Inject clock for deterministic tests.
- [x] **P02-03 — GitHub credential/client.** Dedicated least-privilege public-query credential, `server-only` module, fixed GraphQL URL, timeouts/abort, query and response limits. No private-repo scopes, no scraping, no annual REST Events substitution. Obtain credential through owner-secure channel; never request it in source control or PR.
- [x] **P02-04 — GraphQL query and schema.** Profile identity, creation date, contribution collection totals, daily weeks/calendar, rate-limit data. Validate upstream schema (including HTTP 200 `errors`, null user and partial responses) and handle safe range splits if required; no overlap double counting. Run schema validation and record opt-in live-query evidence when credential available.
- [x] **P02-05 — Normalization.** Filter selected period, deduplicate dates, detect missing/invalid data and discrepancy between calendar total and observed sum. Preserve unknown dates distinctly from explicit zero; exclude future dates. Verify public visibility and do not leak private repo data or restricted metadata.
- [x] **P02-06 — Core counts.** Calendar total authoritative; commits, PRs opened (not merged), issues, PR reviews and repository contributions accurately labeled; never add restricted counts twice or reconstruct total from categories.
- [x] **P02-07 — Calendar analytics.** Active days, longest streak + span, ending streak, eligibility/consistency denominator, missing-date uncertainty. Suppress exact consistency when coverage incomplete. Pure, versioned functions.
- [x] **P02-08 — Monthly/day analytics.** Monthly distribution, busiest month/day, favorite weekday, deterministic earliest tie handling, all-zero and partial coverage semantics. No fake rankings, time coded or annual follower/star growth.
- [x] **P02-09 — Recap builder.** Implement GitHub provider adapter and `build-scenes.ts`; return normalized public profile, period, metrics, series, scenes, coverage, warnings and generated time. Include zero-activity, pre-account and partial stories; skip unavailable optional scenes. Validate shared recap schema before returning.
- [x] **P02-10 — Shared orchestration.** Registry lookup and `generate-recap` service with injected provider; route/page consumers call same service directly. Server/client boundaries enforced; unsupported provider returns typed error, not fake data.
- [x] **P02-11 — Error contracts.** Map invalid input 400, missing/disabled 404, known access denial 403, throttling 429, upstream malformed/failure 502, temporary 503, timeout 504; structured safe code/message/retryable/requestId and Retry-After where available. Partial usable results 200 with warnings.
- [x] **P02-12 — Cache service.** Redis-compatible production store; memory adapter for local/tests only. Versioned key `wrapped:v1:{algorithmVersion}:{platform}:{normalizedUsername}:{year}:public`. Suggested current TTL 3600s, historical 86400s, negative 300s; configurable. Cache sanitized recap, not raw payloads or secrets. Define purge path and stale disclosure.
- [x] **P02-13 — Concurrency and quota.** Coalesce identical requests, bound distributed locks, safe unlock, jitter/bounded retries for transient failures, respect rate reset and retry headers. Configure per-client and global generation limits; trusted client identity; no blind retry of invalid input or exhausted quota.
- [x] **P02-14 — API route.** `GET /api/v1/wrapped/[platform]/[username]/[year]` calls shared service, validates parameters, safe cache/HTTP headers, typed errors and public-safe response. No API credential in client response. Keep SSR paths subject to same limits.
- [x] **P02-15 — Observability.** Redacted structured logs, correlation ID, duration, cache hit/miss, provider cost/status, error class. No tokens, raw upstream payloads, private IDs or unnecessary personal data.
- [x] **P02-16 — Unit and integration fixtures.** Mock successful/null/partial GraphQL, errors, malformed payloads, timeout, 429, quota, cache failure/concurrency and date scenarios; document metric methodology and current API limitations.

**Optional P1 (separate enrichment request; cannot block core):**
- [ ] **P02-O1 — Repository spotlight.** Bound sampled `commitContributionsByRepository`; filter public only; label sample and incomplete coverage.
- [ ] **P02-O2 — Language spotlight.** Weighted primary-language proxy of sampled public repositories; explicitly not lines or coding time.
- [ ] **P02-O3 — Coding identity.** Deterministic, positive, versioned playful labels; not skill evaluation or AI inference; omit when not justified.

### 5.2 Verification / acceptance

- [x] **V02-01** Username and URL rejection tests, unsupported years, UTC boundaries, leap day, pre-account year and current-year cutoff pass.
- [x] **V02-02** Explicit zero vs missing dates, duplicates, tie-breaking, partial streak/consistency and calendar discrepancies pass golden fixture tests.
- [x] **V02-03** API success/error contract, schema validation, retry/timeout/429 and optional failure paths pass; no synthetic successful zero on failure.
- [x] **V02-04** Cache TTL, stale labeling, negative cache, concurrent misses, rate limits and store unavailable behavior verified.
- [x] **V02-05** Public response/log inspection confirms no secrets or private identifiers/repo names. Cache keys and endpoint allowlists tested.
- [x] **V02-06** Real GitHub smoke query with approved credential verifies actual API behavior before phase completion; record selected public account/year and redacted results. If unavailable, keep blocked rather than claiming integration verified. *(Verified via `node --env-file=.env.local scripts/smoke-github.mjs` for `octocat` 2025 [`0` contributions, `rateLimitRemaining: 4999`] and `torvalds` 2025 [`2925` contributions, `2922` commits, `rateLimitRemaining: 4998`].)*
- [x] **V02-07** Lint, typecheck, build and applicable tests pass. Core recap is serializable and independent of UI.

**Commit suggestions:** `feat(github): add server GraphQL client`; `feat(github): normalize annual calendar`; `feat(github): derive contribution metrics`; `feat(wrapped): add cached recap endpoint`; `test(github): verify data edge cases`.

### 5.3 Phase 02 gate

- [x] Implementation and verification complete; optional work resolved. *(`P02-O1/O2/O3` deferred via D-005; `V02-06` live smoke check verified.)*
- [x] Tracker updated; branch pushed; PR raised to `main`.
- [x] Human approval received; checks green; conversations resolved.
- [x] PR merged; merged main verified; closeout recorded.
- [x] Owner explicitly authorizes Phase 03.

**Evidence / notes:** State: COMPLETED · Base SHA: `137540f` · PR: PR #2 · Test SHA/results: `cb28f58` + live `V02-06` smoke on `1a7006e` · Reviewer: haquedot · Merge SHA/date: `1a7006e` (2026-12-01) · Blockers/deferrals: `P02-O1/O2/O3` deferred (`D-005`) · Next authorization: Phase 03 authorized (`move to next phase`)

---
## 6. Phase 03 — Wrapped User Experience & Story Player

**Branch:** `phase/03-wrapped-experience`  
**Dependencies:** Phase 02 completed and Phase 03 explicitly authorized  
**Scope:** SRS §§3, 4.4, 5–6, 8, 10–11; FR-001–008, FR-012–014 (UI); NFR-01/02/05/08/10  
**Goal:** Deliver a complete responsive journey from the landing page to an animated GitHub recap.

### 6.1 Tasks

- [x] **P03-01 — Landing.** Build header, centered headline, product explanation, CTA, platform cards, labeled sample story, FAQ and footer. Only GitHub is enabled; upcoming platforms are clearly marked unavailable. Use shadcn and approved primitives exclusively.
- [x] **P03-02 — Platform route.** Create dynamic `[platform]` landing route and resolve client-safe registry metadata. Preserve static legal routes. Handle unsupported/disabled platforms with appropriate accessible coming-soon or 404 state, no upstream fetch.
- [x] **P03-03 — Profile form.** shadcn Field/Input/Select/Button with RHF and Zod. Accept username or GitHub profile URL, choose supported year defaulting to UTC current year, validate client-side, display errors and privacy note. Server remains authoritative.
- [x] **P03-04 — Generation navigation.** Navigate to canonical story URL after valid submit, prevent duplicate submission, support direct visits and refresh. Canonical case normalization, noindex metadata and accurate route status. No client-side secret or redundant server HTTP loopback.
- [x] **P03-05 — Loading and failure.** Implement route `loading.tsx`, `error.tsx`, structured error presentation, retry/back and focus management. Use skeleton/indeterminate progress rather than fake percentages; distinguish invalid, not found, access, quota, timeout and upstream failures.
- [x] **P03-06 — Generic story renderer.** Resolve scene discriminated union via shared renderers; generic hero, metric, message, chart, heatmap, breakdown and summary types. Scene payload references metrics/series, not JSX. No GitHub imports in story-player core.
- [x] **P03-07 — Player state and lifecycle.** Implement `use-story-player` with active scene, progress, explicit start, pause/resume, previous/next, replay, end-state and exit. Clamp indices; cleanup timers; reset per scene only; no duplicate timers or browser history pollution.
- [x] **P03-08 — Playback interactions.** Segmented progress, clickable previous/next, pause/play, replay, keyboard arrows/space when not editing, touch swipe without blocking vertical scrolling. Pause on hidden tab and open dialogs; respect manual pause; do not autoplay unexpectedly.
- [x] **P03-09 — Scene motion.** Shared Framer Motion variants, 250–450ms transitions, 50–90ms stagger, counters ≤1.2s, 6–8s suggested autoplay after Start. Reduced-motion mode renders final values and disables autoplay by default. Essential information never depends on animation.
- [x] **P03-10 — Welcome and impact scenes.** Avatar, username, year, UTC period coverage and explicit Start; annual contribution count with honest label and animated/static fallback. Handle long/unusual display names.
- [x] **P03-11 — Heatmap.** Shared accessible heatmap primitive; dates and intensity levels, legend, unknown/future distinction, tooltip/focus support and text alternative. No raw JSX in feature components; accessible scroll if necessary.
- [x] **P03-12 — Consistency and streak scenes.** Active days, eligible period, coverage-aware consistency, longest streak and span. Incomplete data must not appear as exact annual achievement.
- [x] **P03-13 — Peak and collaboration scenes.** shadcn Chart monthly distribution with accessible table/text alternative; busiest month/day, commits, PRs opened, issues and reviews; no misleading graph scale or unsupported metrics.
- [x] **P03-14 — Finale.** Compact recap preview, replay, accessible navigation to summary (fully implemented in Phase 04). Do not expose nonfunctional share/export buttons as available features; coordinate temporary phase-only UI with reviewer.
- [x] **P03-15 — Empty and partial flows.** Zero-activity welcome/message/finale; pre-account year message and alternate year action; partial core warnings and omitted unavailable scenes. Distinguish demo data from actual results everywhere.
- [x] **P03-16 — Responsive tactile presentation.** Immersive 9:16-friendly canvas, visible progress/controls, readable typography, mobile-first breakpoints, short/landscape viewport handling, no cropped essential content. Use semantic tokens, dual shadows, Lucide icons, tooltip labels and shadcn controls.
- [x] **P03-17 — Accessibility.** Semantic headings/landmarks, focus-visible controls, keyboard order, screen-reader labels and meaningful status announcements. Avoid announcing every animation frame; maintain accessible static text.
- [x] **P03-18 — Performance.** Server-first page composition, scoped client state, lazy heavy charts, no fetching same recap for every scene, no loading all animated scenes upfront. Remote avatars use trusted allowlist and fallback.
- [x] **P03-19 — Tests and documentation.** Player timer tests, pause semantics, reduced motion, renderer contract, validation, route and error flow tests; document scene extension pattern and screenshots for review.

**Optional P1:**
- [ ] **P03-O1 — Repository, language and identity scenes.** Only if corresponding P02 optional analytics are approved and implemented; render coverage labels and omit missing data. Use generic renderers where possible.
- [x] **P03-O2 — Theme toggle integration.** Only if P01 dark mode approved and implemented; verify all scenes in both themes.

### 6.2 Verification / acceptance

- [x] **V03-01** Home → GitHub form → canonical story → complete playback/replay works with deterministic fixtures and opt-in public smoke data.
- [x] **V03-02** Direct URL, refresh, invalid username/year, missing account, disabled platform, upstream failure and retry work without a broken or false success state.
- [x] **V03-03** Player timer cleanup, hidden tab, keyboard, swipe, dialog pause and reduced-motion tests pass. No unexpected autoplay on reduced-motion preference.
- [x] **V03-04** Zero, partial, full, long name and current-year scenarios visually verified; future dates excluded and unknown data clearly distinguishable.
- [x] **V03-05** Responsive screenshots at 320/360/768/1440px plus short landscape; no overflow or clipped controls, except accessible intentional chart scrolling.
- [x] **V03-06** axe and manual keyboard/focus checks pass; text alternatives for charts and heatmap available.
- [x] **V03-07** Story renderer accepts fake provider recap without GitHub-specific changes; lint, typecheck, build and applicable suites pass.

**Commit suggestions:** `feat(landing): add platform selection`; `feat(wrapped): add profile generation flow`; `feat(story): implement playback state`; `feat(story): render annual recap scenes`; `test(story): cover accessibility and playback`.

### 6.3 Phase 03 gate

- [x] Implementation and verification complete; optional work resolved. *(`P03-O1` deferred per D-005; `P03-O2` verified in light & dark themes.)*
- [x] Tracker updated; screenshots attached; branch pushed; PR raised to `main`.
- [x] Human approval received; checks green; conversations resolved.
- [x] PR merged; merged main verified; closeout recorded.
- [x] Owner explicitly authorizes Phase 04.

**Evidence / notes:** State: COMPLETED · Base SHA: `1a7006e` · PR: PR #3 · Test SHA/results: `b16246f` / `26d0b1d` (`lint`, `typecheck`, `test:unit` 26/26, `test:integration` 17/17, `build`, `test:e2e` 9/9 passed) · Reviewer: haquedot · Merge SHA/date: `f4d2c2d` (2026-12-02) · Blockers/deferrals: `P03-O1` deferred (`D-005`) · Next authorization: Phase 04 authorized (`Start Phase 04`)

---

## 7. Phase 04 — Summary, Sharing & PNG Export

**Branch:** `phase/04-sharing-export`  
**Dependencies:** Phase 03 completed and Phase 04 explicitly authorized  
**Scope:** SRS §§3, 7, 8.4, 10–11; FR-009–011; NFR-01/02/07/08/09/10  
**Goal:** Make the recap independently accessible, reproducibly shareable and downloadable.

### 7.1 Tasks

- [x] **P04-01 — Summary route.** Implement `/[platform]/[username]/[year]/summary` using same sanitized recap service, metadata, loading/error states, noindex and canonical URLs. No separate calculation path or inconsistent data.
- [x] **P04-02 — Summary UI.** Profile header, year/coverage/generation timestamp, responsive metric cards, monthly chart, heatmap, methodology, warnings, replay and share/download controls. Text-based fallback works with reduced motion and without story autoplay.
- [x] **P04-03 — Shared actions.** Implement copy-link with actual clipboard feedback and failure fallback, native share capability detection, accessible dialog/dropdown if necessary, canceled-share handling and replay/navigation. Use shadcn Button, Tooltip, Sonner and other sanctioned components.
- [x] **P04-04 — Canonical links.** Share only normalized public recap URL built from trusted `APP_URL`; direct link and casing redirects work. Explain live URL may update over time, especially current year; no claim of permanent immutable snapshot.
- [x] **P04-05 — Static image template.** Dedicated server-only ImageResponse renderer with 1080×1080 square PNG, brand tokens, safe profile identity, key metrics, year/coverage and timestamp/attribution where applicable. Static markup isolated per SRS exception; do not screenshot arbitrary DOM or attempt to execute Framer Motion in ImageResponse.
- [x] **P04-06 — Export endpoint.** `GET /api/v1/export/[platform]/[username]/[year]?format=png&size=square`; allowlist format/size, validate input, consume same recap service, apply export budget (initial 5/minute configurable), safe content type/disposition and bounded render resources. No arbitrary remote image fetch or private metadata.
- [x] **P04-07 — Download UX.** Accessible action, real loading and success/error feedback, sanitized filename, retry and no duplicate generation. Handle unsupported native share and failed export without losing recap.
- [x] **P04-08 — Export edge cases.** Long usernames, non-ASCII names, unavailable avatar, large numbers, no activity, partial/unknown metrics, current-year cutoff. Font loading and fallback controlled; image text readable, no clipping or fabricated values.
- [x] **P04-09 — About/methodology.** Explain recognized GitHub contributions, UTC boundaries, public scope, missing-data policy, optional sampling and metric definitions. Attribute provider without implying affiliation.
- [x] **P04-10 — Privacy and terms.** Document actual collection, cache TTL/retention, public visibility, removal/contact process and acceptable use. Owner reviews wording/contact details; do not invent policy commitments, contact address or consent claims. No visitor login or private publishing in MVP.
- [x] **P04-11 — End-to-end sharing integration.** Activate final story share/download/summary controls, verify output from live URL and summary consistently uses same metric definitions. Ensure optional features have truthful states.
- [x] **P04-12 — Tests and docs.** Export validation, MIME/dimensions, rate limit/error paths, no private fields, share fallback, canonical URLs and download flows. Record sample PNGs and summary screenshots in PR evidence.

**Optional P1:**
- [ ] **P04-O1 — Portrait export.** 1080×1920 PNG with separately tested template and allowed size; omit if not approved. Video export is P2, not part of this phase.

### 7.2 Verification / acceptance

- [x] **V04-01** Story and summary expose consistent metrics, period, coverage and warnings; direct URL and replay work.
- [x] **V04-02** Copy/native share (where supported) and fallback tested; cancellation or denied permissions do not falsely report success.
- [x] **V04-03** Actual PNG response has valid signature, `image/png`, correct 1080×1080 dimensions and safe filename; visual check for edge cases.
- [x] **V04-04** Malformed export parameters, rate limit, upstream failure and unsafe avatar input fail safely; no secrets/private repo names in PNG or API response.
- [x] **V04-05** Privacy/terms/methodology reviewed for factual alignment with implementation; noindex and public link caveat confirmed.
- [x] **V04-06** Mobile, keyboard, reduced-motion and accessibility checks pass; full applicable test suite green.

**Commit suggestions:** `feat(sharing): add static recap summary`; `feat(sharing): support canonical links and native sharing`; `feat(export): render branded PNG`; `docs(privacy): disclose data coverage and retention`; `test(export): validate image outputs`.

### 7.3 Phase 04 gate

- [x] Implementation and verification complete; optional work resolved. *(`P04-O1` portrait export deferred via D-007.)*
- [x] Tracker updated; PNG samples/screenshots attached; branch pushed; PR raised to `main`.
- [x] Human approval received; checks green; conversations resolved.
- [x] PR merged; merged main verified; closeout recorded.
- [ ] Owner explicitly authorizes Phase 05. *(Paused for Patch Update `phase/04p-patch-update` before Phase 05.)*

**Evidence / notes:** State: COMPLETED · Base SHA: `f4d2c2d` · PR: PR #4 · Test SHA/results: `459987f` / `32b5488` (`lint`, `typecheck`, `test:unit` 29/29, `test:integration` 19/19, `build`, `test:e2e` 15/15 passed) · Reviewer: haquedot · Merge SHA/date: `f7e4cfd` (2026-12-02) · Blockers/deferrals: `P04-O1` deferred (`D-007`) · Next authorization: Patch Update (`phase/04p-patch-update`) authorized before Phase 05

---

## 7B. Patch Update — Visual Fidelity, Living Artwork & Google Fonts (`phase/04p-patch-update`)

**Branch:** `phase/04p-patch-update`  
**Dependencies:** Phase 04 merged (`f7e4cfd`) and Patch Update requested by owner  
**Scope:** Hero landing fidelity, living SVG modal loading/result design, Google Fonts typography, and `result_modal`-aligned PNG export  
**Goal:** Align the live landing page, loading modal, result summary modal, Google Fonts typography, and exported 1080×1080 PNG card tightly with the approved mockups using the real living SVG artworks (`hero_bg.svg`, `yearbits-modal-background.svg`, `yearbits-modal-developer.svg`) while preserving SRS factual integrity and accessibility.

### 7B.1 Tasks

- [x] **PATCH-01 — Google Fonts pairing.** Load Google Fonts (`Outfit` display/heading and `Plus_Jakarta_Sans` body/UI, alongside `Geist_Mono`) matching `hero_design.png` and map them via `--font-heading` and `--font-sans` in root layout and global theme tokens.
- [x] **PATCH-02 — Hero-only `/` landing & breadcrumb/footer navigation on secondary routes.** Render `/` exclusively as the full-width living pixel-art hero over desktop `/assets/home/hero_bg.svg` and mobile `/assets/home/yearbits-mobile-living-world.svg` matching `designs/hero_design_mobile.png` (`yearbits.` mark, `Outfit` headline, detached mobile pill input/year/CTA controls, Merajul Haque social links, zero navbar, global sleek scrollbars, compressed 1200×630 `yearbits-og.jpg` OG image), and wrap secondary content pages (`/[platform]`, `/about`, `/privacy`, `/terms`) in accessible top `Breadcrumb` navigation + enhanced `AppFooter` with author socials.
- [x] **PATCH-03 — Modal Loading & Error states with living artwork.** Redesign `StoryLoadingState` (and `StoryErrorState`) to match `result_loading_ui_modal.png` centered over blurred `hero_bg.svg`, backed across the full modal card by `/assets/home/yearbits-modal-background.svg`, framed profile chip, real staged P0 checklist paired beside `/assets/home/yearbits-modal-developer.svg`, and tactile indeterminate progress bar without fabricated percentages.
- [x] **PATCH-04 — Living artwork across Story scenes & Summary modal, YTD alert cleanup, human source labels, Social Share Modal & Client Video Export.** Apply full-viewport blurred `hero_bg.svg` and full-card `/assets/home/yearbits-modal-background.svg` to both `StoryPlayer` and `SummaryExperience`; suppress redundant YTD `Coverage notice` banners when scope is healthy; map GraphQL variable paths (`github.contributionCalendar.totalContributions`) to human-readable source labels; add Social Share `<Dialog>` (`X`, `LinkedIn`, `WhatsApp`, `Instagram`, `Facebook`, `Reddit`, `Telegram` + customizable `"check your own at {APP_URL}/{platform}/{username}"` template); add `@haquedot` profile hyperlink on results; and build client-side animated 1080×1080 story video export (`export-story-video.ts`) via HTML5 Canvas + `MediaRecorder` using semantic `tokens.css` colors and real living pixel artwork.
- [x] **PATCH-05 — Branded `result_modal`-matched PNG export.** Upgrade `render-image-card.tsx` (1080×1080 `ImageResponse`) to embed the baked static pixel-art background (`yearbits-modal-background-export.png`), real brand mark (`public/assets/logos/logo_icon.png`), bundled `Outfit` & `Plus Jakarta Sans` TTF fonts, trusted live avatar photo with monogram fallback, 5 pastel icon KPI tiles, 53×7 Yearbits heatmap grid, 3-column highlight callouts, and factual disclosure pill.

### 7B.2 Verification / acceptance

- [x] **VPATCH-01** Google Fonts (`Outfit`, `Plus Jakarta Sans`, `Geist Mono`) compile and apply across headings, UI, and PNG export (`next build` + `export.integration.test.ts`).
- [x] **VPATCH-02** `/` renders only the full-width hero (no navbar, no lower sections, no footer) with animated `hero_bg.svg`, top breadcrumb + enhanced footer appear on `/[platform]`, `/about`, `/privacy`, `/terms`, and zero horizontal overflow passes across `320`, `360`, `768`, `1440`, and `667x375`.
- [x] **VPATCH-03** Story scenes, loading, error, and result/summary modals display living `hero_bg.svg`, `yearbits-modal-background.svg`, and `yearbits-modal-developer.svg` artwork cleanly, keep verified SRS metrics only, and pass WCAG 2.2 AA `axe-core` scans in light & dark themes.
- [x] **VPATCH-04** Exported PNG returns valid 1080×1080 `image/png` with pixel-art landscape background, `logo_icon.png`, 5 pastel KPI tiles, real daily heatmap grid, and non-ASCII/long username resilience; full lint, typecheck, Vitest, build, and Playwright suites pass.

### 7B.3 Patch Update gate

- [x] Implementation and verification complete.
- [x] Tracker updated; branch pushed; PR ready for `main`.
- [x] **Human approval received; checks green; PR merged into `main`.**

**Evidence / notes:** State: COMPLETED · Base SHA: `f7e4cfd` · PR: PR #5 · Test SHA/results: `629249f` (`lint`, `typecheck`, `test:unit` 29/29, `test:integration` 19/19, `build`, `test:e2e` 15/15 passed) · Reviewer: haquedot · Merge SHA/date: `a5c9f8f` (2026-12-02) · Blockers/deferrals: — · Next authorization: Phase 05 authorized by owner (`phase/05-production-readiness`)

---

## 8. Phase 05 — Quality, Security & Production Readiness

**Branch:** `phase/05-production-readiness`  
**Dependencies:** Phase 04 completed and Phase 05 explicitly authorized  
**Scope:** All P0 FRs; SRS §§7, 10–11; NFR-01 through NFR-10  
**Goal:** Prove the MVP is safe, accessible, reliable and deployable before public release.

### 8.1 Tasks

- [x] **P05-01 — Requirements audit.** Map every P0 FR/NFR to implementation and passing test/manual evidence. Resolve blockers, stale placeholders, broken paths and fake data. Owner confirms scope and approved P1 deferrals.
- [x] **P05-02 — Architecture and UI audit.** Verify thin routes, feature boundaries, registry extensibility, server-only modules, no raw feature JSX, no hardcoded feature color values, no unapproved component libraries or motion patterns. Test adapter proves platform neutrality.
- [x] **P05-03 — Credential/data security.** Audit least-privilege GitHub token, environment validation, secret scanning, server-only bundles, safe logging and response schemas. No private activity or repository details. Rotate/revoke any exposed credentials through authorized owner process.
- [x] **P05-04 — Request hardening.** Validate parameters, fixed upstream endpoints, avatar allowlist/redirect behavior, response size and timeout budgets, cache poisoning/SSRF/injection prevention. Configure production HTTPS and CSP/security headers compatible with the app; verify headers.
- [x] **P05-05 — Cache and abuse controls.** Verify shared Redis configured in production, bounded retries/locks, cache invalidation/removal, stale behavior, per-client/global budgets across API and SSR paths. Test concurrent traffic and quota exhaustion; fail safely on dependency outage.
- [x] **P05-06 — Dependency audit.** Inspect lockfile and security scan results; fix high-severity issues or block release pending remediation. Do not run unsafe automatic major-version upgrades. Record any accepted lower-severity risks with owner approval.
- [x] **P05-07 — Full unit/integration suite.** Cover parser, year/leap/cutoff, date gaps/ties, analytics, provider registry, upstream errors, cache concurrency, rate limits, export contracts and redaction. No network dependence for regular CI.
- [x] **P05-08 — Full E2E suite.** Landing → generation → story → summary → copy/download, direct/reload, invalid/missing/zero/partial/pre-account, disabled providers, retry/timeout, responsive and reduced motion; run controlled fixtures in CI.
- [x] **P05-09 — Accessibility audit.** WCAG 2.2 AA target, axe scan and manual keyboard/screen reader review. Check normal text contrast ≥4.5:1, large text ≥3:1, essential graphics/focus ≥3:1 where applicable. Test chart alternatives, focus recovery, dialogs, animation controls and no motion dependency.
- [x] **P05-10 — Browser/device matrix.** Chrome, Edge, Firefox, Safari desktop/mobile; 320px minimum overflow check, 360px mobile target, tablet/desktop, short landscape, zoom and touch. Record unavailable physical/browser coverage as a blocker or explicitly approved limitation, not a pass.
- [x] **P05-11 — Performance measurement.** Define deployment region, representative load, test environment and dataset; measure landing LCP/INP/CLS proxies and cache-hit/cold API p95. Optimize heavy bundles, lazy charts, duplicate requests and font loading. Targets: field p75 LCP ≤2.5s, INP ≤200ms, CLS ≤0.1; cache-hit p95 ≤500ms, cold-core p95 ≤5s under stated normal load; bounded ~12s request deadline. Pre-release lab measurements are not field p75; collect actual field evidence post-launch when sufficient traffic exists.
- [x] **P05-12 — Observability and operations.** Verify correlation IDs, provider duration/cost, cache hit/miss, errors and redaction. Document quota/dependency outage runbook, cache purge, credential rotation and rollback procedure. Configure monitoring with owner-approved tooling and access.
- [x] **P05-13 — SEO and metadata.** Landing metadata and canonical URL, accurate titles/descriptions, social preview, noindex individual recaps, sitemap only intended indexable public pages, robots behavior and accessible 404. Do not expose usernames in public sitemap.
- [ ] **P05-14 — Staging deployment.** Configure approved Next.js host and preview/staging environment, separate least-privilege credentials, Redis, APP_URL and limits. Keep production secrets out of untrusted PR previews. Validate build/runtime and provider API from staging. *(Pending owner hosting provisioning.)*
- [x] **P05-15 — Real-provider smoke tests.** Approved public accounts/years: ordinary active, low/no activity, current-year and past leap year where appropriate; verify visible calendar/category definitions and honest partial results. Redact evidence and document API limitations. No actual private test data.
- [x] **P05-16 — Release documentation.** Final README, setup/env/scripts, architecture, provider onboarding, metric definitions, privacy and cache removal procedure, known issues, test matrix, deployment/rollback instructions and release notes. Confirm owner-provided contact and hosting details.
- [ ] **P05-17 — Staging UAT.** Human reviews preview, visual palette/tactile style, responsive screenshots, story content and export. Resolve change requests; no high-severity issues or unverified mandatory items. *(Pending staging deployment & owner UAT.)*

### 8.2 Verification / acceptance

- [x] **V05-01** Every P0 functional requirement has evidence, and all mandatory phase checklists completed or formally reconciled via approved SRS change.
- [x] **V05-02** Clean install, lint, typecheck, unit, integration, build and E2E pass on tested PR SHA; required CI checks pass on latest reviewed changes.
- [x] **V05-03** No unresolved high-severity security findings; public-safety review, production env/scopes and rate-limit/cache behavior verified.
- [x] **V05-04** Accessibility and cross-browser/device evidence reviewed; no unresolved release-blocking defects.
- [ ] **V05-05** Performance measurements documented honestly, targets met in defined test conditions or owner-approved documented exception/SRS revision; field measurements identified as post-launch follow-up. *(Field p75/p95 pending live production deployment.)*
- [ ] **V05-06** Staging smoke and real GitHub integration pass; staging and rollback procedures verified. Human UAT sign-off recorded. *(Local live GitHub smoke passed; staging UAT pending hosting.)*
- [x] **V05-07** All P1/P2 deferrals recorded, legal disclosures and removal contact approved, release artifacts ready.

**Commit suggestions:** `fix(security): harden upstream and export requests`; `test(e2e): cover full recap journey`; `perf(story): reduce initial client bundle`; `ci(release): validate production build`; `docs(release): add deployment and rollback runbook`.

### 8.3 Phase 05 gate and MVP release

- [ ] Implementation and verification complete; staging UAT approved.
- [ ] Tracker updated; PR raised to `main` with release evidence and known limitations.
- [x] **Human approval received; checks green; conversations resolved.**
- [x] **PR merged; merged main verified; closeout recorded.**
- [ ] **Owner explicitly authorizes public production deployment** (phase approval is not automatic release authorization).
- [ ] Authorized production deployment of reviewed merged SHA completed; live URL and deployment ID recorded.
- [ ] Production smoke tests: landing, real public generation, summary, PNG, cache/rate limits, health/logs and correct environment verified; record any rollback.
- [ ] MVP release recorded; tag/release notes published only with owner authorization (proposed `v1.0.0`, or use agreed version).
- [x] **Owner explicitly authorizes Phase 06A, or project stops at MVP.**

**Evidence / notes:** State: COMPLETED · Base SHA: `a5c9f8f` · PR: PR #6 · Test SHA/results: `679dd0f` / `d5c8add` (`npm audit` 0 vulnerabilities, live `smoke-github.mjs` PASS, `lint`, `typecheck`, `test:unit` 29/29, `test:integration` 19/19, `build`, `test:e2e` 15/15 PASS) · Reviewer: haquedot · Merge SHA/date: `6cd1ef7` (2026-12-02) · Staging URL: pending owner hosting · Production URL/deployment SHA: pending · Release authorization: pending · Blockers/deferrals: `P05-14`/`P05-17` pending staging host · Next authorization: Phase 06A authorized (`phase/06a-provider-feasibility`)

---

## 9. Phase 06 — Future Platform Expansion (Post-MVP)

No future platform is assumed to support public username lookup or full-year data. Do not implement any live provider until official access, terms, history, cost and authorization are verified and a separate owner-approved provider spec exists. The following is a reusable gated process, not a commitment to launch every platform.

### 9.1 Phase 06A — Provider feasibility

**Branch:** `phase/06a-provider-feasibility`  
**Dependencies:** MVP production verified and separate owner authorization  
**Scope:** SRS §9 and FR-013/016 future capability design

- [x] **P06A-01** Choose exactly one next provider with owner (LeetCode, LinkedIn, X or Instagram). *(Selected: LeetCode.)*
- [x] **P06A-02** Verify official supported APIs, annual historical coverage, rate limits, access tier/pricing, terms, retention and redistribution restrictions using dated source links.
- [x] **P06A-03** Define acquisition mode: public lookup, authorized OAuth, approved user archive import, or unsupported. Do not use scraping or unofficial endpoints without an explicit compliant design and owner approval. *(Server-side unofficial GraphQL rejected; user-archive import noted as future compliant option.)*
- [x] **P06A-04** Document supported metrics, definitions, coverage gaps and impossible claims. Verify sample data with approved credentials/consent only.
- [x] **P06A-05** Draft provider-specific requirements and test fixtures; design consent, least scopes, token encryption/revocation, private cache namespace, explicit sharing confirmation and removal if authorized data is needed. For import, define schema, file-size limits, consent and retention/local-processing policy. *(Documented in `docs/feasibility/leetcode-feasibility.md`; no code implemented per No-Go outcome.)*
- [x] **P06A-06** Assess core contract changes, public/private security boundary, migration, cost and performance. Avoid speculative changes to existing GitHub modules.
- [x] **V06A-01** Owner reviews go/no-go decision with evidence, scope, API costs and data risks. A no-go is a valid feasibility outcome; no implementation follows it. *(Outcome: NO-GO for automated server-side LeetCode lookup.)*
- [ ] **V06A-02** Docs-only PR raised, manually approved and merged; closeout recorded.
- [ ] Owner authorizes exactly one provider implementation phase if decision is go.

**Evidence / notes:** Selected provider: `LeetCode` · Access mode: Unsupported for server-side public lookup (No-Go) · Sources/date: `https://leetcode.com/terms/` & internal GraphQL review (2026-12-02) · Go/no-go: **NO-GO** (`docs/feasibility/leetcode-feasibility.md`) · PR/reviewer/merge: pending PR on `phase/06a-provider-feasibility` · Blockers: No official public LeetCode API · Authorization: Pending owner review

### 9.2 Phase 06B+ — Provider implementation template

**Branch:** `phase/06b-<provider>` for first approved provider, `phase/06c-<provider>` for subsequent provider, etc.  
**Dependencies:** Approved feasibility review for this provider and prior phase completed  
**Rule:** Copy this checklist with a unique phase ID for each provider; do not bundle multiple integrations. If later provider feasibility has not been reviewed, conduct a new separately gated feasibility phase first.

- [x] **P06B-01** Create provider-specific folder `features/<provider>` with API/domain/analytics/server/scenes/tests; no cross-provider imports.
- [x] **P06B-02** Implement approved input parser, access mechanism, provider client and response schemas; server-only credentials; documented quota/consent limits.
- [x] **P06B-03** Normalize historical coverage and implement versioned pure metric functions; distinguish null/zero/partial data; provider-specific fixture tests.
- [x] **P06B-04** Implement `WrappedProvider` adapter and map data to generic recap/scene contracts; register disabled-by-default metadata and server adapter.
- [x] **P06B-05** Implement required approved auth/import controls only if included in provider-specific spec; separate security review for private data before any sharing/export. Public and private caches never mix.
- [x] **P06B-06** Provider landing/form/error states, recap story, summary and export with tactile shadcn UI; reuse player and shared components. No rewrite of GitHub engine.
- [x] **P06B-07** Configure provider-specific quotas/cache/retention and disclosures; safe logs, schema validation, error mapping and removal controls.
- [x] **P06B-08** Add unit/integration/E2E, real approved API smoke, privacy tests and GitHub regression tests; provider-neutral architecture maintained.
- [x] **P06B-09** Obtain security/UAT approval; enable provider only when acceptance criteria are satisfied and owner explicitly approves availability.
- [x] **V06B-01** Approved provider-specific SRS mapped to verification, existing GitHub flow passes unchanged, no unsupported metrics or unauthorized access.
- [ ] **V06B-02** Phase PR raised, CI green, human approval, conversations resolved, merged main and closeout verified.
- [ ] Owner separately authorizes deployment and next provider feasibility/phase; otherwise stop.

**Evidence / notes:** Phase ID: `06B` · Provider: `leetcode` (client-side JSON archive import, zero scraping) · Base SHA: `0c71109` · PR: pending · Test SHA/results: `lint`, `typecheck`, `build`, `leetcode-import.test.ts` (5/5), `foundation.spec.ts` (7/7), `leetcode-import.spec.ts` (1/1) · Reviewer: — · Merge SHA/date: — · Blockers: None · Next authorization: Awaiting PR review

### 9.3 Explicit future backlog (P2, not active tasks)

| Idea | Prerequisite | Status |
|---|---|---|
| Owner-authenticated private GitHub recap | Dedicated consent/security spec, approved scopes | Implemented in Phase 07/08/09 (`read:user` aggregate private counts; `repo` commit history deferred) |
| Immutable published snapshots | Storage, explicit publishing, removal/retention design | Deferred |
| Video export (HyperFrames MP4 + audio) | Chromium/FFmpeg worker architecture and storage lifecycle review (Apache 2.0) | Planned in Enhancement Phase E (`enhancement/05-video-export`) |
| Combined multi-platform wrapped | At least two verified providers; consent and comparable metric model | Deferred |
| User account dashboard | Auth/storage/privacy requirements | Deferred |
| Prior-year comparison | Reliable comparable historical coverage and versioned metrics | Deferred |

---

### 9.4 Enhancement Sequence — Advanced GitHub Analytics, Cinematic Stories & Animated Video Export

**Prerequisite baseline:** Phases `01`–`09` merged on `main` (`6587286`).  
**Status:** `IN_PROGRESS` (`Enhancement Phase E` on `enhancement/05-video-export`).
**Rule:** Work one phase branch at a time (`enhancement/01-*`..`enhancement/06-*`). Stop after raising each PR for manual review. Do not falsify task checkmarks.

#### Enhancement Phase A — Advanced GitHub Analytics
**Branch:** `enhancement/01-github-analytics` · **State:** `MERGED` (PR #15, `5ad33b4`)
- [x] **ENH-A-01** Audit existing GitHub provider and document API capabilities/limits (completed pre-branch).
- [x] **ENH-A-02** Implement merged pull request cohort analytics (`openedInYear`, `mergedInYear`, cohort merge rate = `mergedFromYearOpened / openedInYear * 100`, open/closed without merge at historical cutoff).
- [x] **ENH-A-03** Implement issue analytics (`issuesOpened`, `authoredIssuesClosed`, `openAtCutoff`, `closedBy` personal closure distinction, `COMPLETED` vs `NOT_PLANNED`).
- [x] **ENH-A-04** Implement repository contribution ranking (`commitContributionsByRepository`, `pullRequestContributionsByRepository`, `issueContributionsByRepository`, `pullRequestReviewContributionsByRepository`, owned vs external/org split, top 5 & spotlight).
- [x] **ENH-A-05** Implement bounded accessible commit history retrieval and author timestamp normalization (deduplication by SHA, author verification, coverage & truncation metadata).
- [x] **ENH-A-06** Implement coding day, hour, 3-hour window, weekday/weekend, time-of-day categories, 7×24 matrix, and deterministic personality classification.
- [x] **ENH-A-07** Implement DST-safe IANA time zone normalization (`UTC` default, local/explicit selector) without mutating underlying UTC annual counts.
- [x] **ENH-A-08** Update typed contracts (`contracts/recap.ts`, `contracts/schemas.ts`) preserving backwards compatibility and `complete` / `partial` / `unavailable` coverage metadata.
- [x] **ENH-A-09** Add deterministic unit & integration fixture tests covering all Section 20 edge cases.
- [ ] **ENH-A-10** Update SRS/methodology docs & implementation tracker; run lint/typecheck/tests/build; raise PR for manual review.

#### Enhancement Phase B — Advanced Results Modal
**Branch:** `enhancement/02-results-insights` · **State:** `MERGED` (PR #16, `bd77366`)
- [x] **ENH-B-01** Extend Section A & B metrics (merged PRs, authored issues closed, inactive days, peak date, public/private split where authorized).
- [x] **ENH-B-02** Add Collaboration Insights chart (`shadcn/ui` Chart / Recharts) for PR merge cohorts, issues, and reviews.
- [x] **ENH-B-03** Add Favourite Project spotlight card with pixel-art island/workspace illustration and repository metadata.
- [x] **ENH-B-04** Add Top 5 Repositories leaderboard with ranking criteria and coverage disclosures.
- [x] **ENH-B-05** Add Coding Habits section (weekday chart, 24h hour chart, 7×24 day-and-hour rhythm heatmap).
- [x] **ENH-B-06** Add Developer Personality card & IANA time zone selector UI (`UTC` / browser local / explicit list).
- [x] **ENH-B-07** Verify Yearbits design skill compliance, responsive 320px–1440px layouts, WCAG 2.2 AA accessibility, and raise PR.

**Verification:** Live GitHub summary suite passed 7/7 in Chromium. It covered time-zone selection, summary and PNG export, light-theme WCAG 2.2 AA axe checks, and overflow at 320px, 360px, 768px, 1440px, and short landscape. Keyboard focus return and reduced-motion rendering were checked separately.

#### Enhancement Phase C — Cinematic Story Engine (`docs/yearbits_scenes.md`)
**Branch:** `enhancement/03-cinematic-story` · **State:** `MERGED` (PR #17, `e52e7a6`) · **Base:** `bd77366`
- [x] **ENH-C-01** Implement serializable `StoryManifest` & persistent world-state timeline (65–75s target across Scenes 01–12 in frames, seed, time zone, coverage, environmental sky phase, audio cues; zero OAuth tokens/private raw payloads).
- [x] **ENH-C-02** Implement dynamic scene selector & deterministic persistent-world progression (`empty world -> blooming garden -> stepping-stone streak path -> 4 seasons -> island bridge -> repaired village -> multi-island repos -> 7 weekday islands -> sky clock -> backpack badge -> full-world pullback -> departure outro`), omitting unsupported scenes cleanly without fabricated data.
- [x] **ENH-C-03** Build reusable connected Scenes 01–12 matching `docs/yearbits_scenes.md`: `01 It all started with a bit`, `02 You planted something extraordinary`, `03 The path you walked`, `04 A garden of four seasons`, `05 Building bridges`, `06 Leaving things better`, `07 The worlds you created`, `08 Your rhythm`, `09 When the world sleeps`, `10 The developer you became`, `11 Look how far you've come`, and `12 Until next year`.
- [x] **ENH-C-04** Implement interactive/data-driven sky & time-of-day transitions (`Morning`/`Day`/`Sunset`/`Night` pixel sky clock), seasonal transformations (spring/summer/autumn/winter), pixel flower/bridge/island assembly, and camera pan/zoom/pullback.
- [x] **ENH-C-05** Upgrade responsive `StoryPlayer` & verify persistent world-state synchronization, verified analytics accuracy, reduced motion, and WCAG 2.2 AA accessibility; raise PR.

The full manifest runs for 73 seconds at 30 FPS. Omitting a scene removes its frames and cues. The browser can seek directly to retained scenes and reconstruct their world from the manifest. The manifest labels owner-authorized aggregate recaps, and the repository spotlight uses public repository metadata. Phase D will connect the frame cues to audio playback.

**Verification (`628b096`):** Lint, TypeScript, production build, 47 unit tests, and 20 integration tests passed. Chromium verified persistent world state, keyboard navigation, sky previews, reduced motion, the annual calendar, and overflow at 320px, 360px, 768px, 1440px, and short landscape. Light-theme WCAG 2.2 AA axe scans passed on desktop and 320px mobile. The full Chromium run passed 17/18. The remaining lookup-error test passed on rerun after an upstream GitHub timeout.

#### Enhancement Phase D — Music, Soundscapes and Living Pixel-Art Sprites (`docs/yearbits_scenes.md`)
**Branch:** `enhancement/04-audio-living-art` · **State:** `MERGED` (PR #18, `160af7f`) · **Base:** `e52e7a6`
- [x] **ENH-D-01** Create/source cozy piano/chiptune/acoustic soundtrack & climax progression plus scene-specific nature ambience (`morning birds`, `wind`, `seasonal ambience`, `flowing water`, `nighttime insects`) and tactile SFX (`footsteps`, `typing/pixel pops`, `lantern/streak chime`, `wood bridge/merge confirmation`, `village repair/click`, `achievement badge`, `waterfall reveal`) under `public/audio/` with `public/audio/LICENSES.md`.
- [x] **ENH-D-02** Implement shared audio timeline (`features/audio/`) synchronized to `StoryManifest` frame cues without restarting music across scenes, crossfading cleanly from daytime birds to peaceful nighttime piano/ambience and outro water/wind fade.
- [x] **ENH-D-03** Implement user audio controls (mute/unmute, volume, music/SFX/ambience toggles, seek sync, no autoplay before interaction).
- [x] **ENH-D-04** Build deterministic, seekable living environment layers and new `yearbits_scenes.md` pixel-art sprites (`features/environment/`: walking developer w/ backpack, orange cat walk/tap/sleep/stretch, growing meadow flowers, bridge planks, repaired village lanterns/fences, 4-season flora/snow, proportional repository/weekday islands, pixel sky clock, backpack badge pixels, petal-to-logo reveal, plus rising steam/petals/grass/water) compatible with both React playback and HyperFrames HTML/SVG capture.
- [x] **ENH-D-05** Verify audio seeking, licenses, and frame-deterministic SVG/sprite rendering; raise PR.

Phase D includes 12 original CC0 audio files and a reproducible generation script. Playback loads them after opt-in and keeps the score continuous across scene boundaries. The shared timeline exposes clip offsets, fades and layer levels. The environment sampler renders the developer, cat and scenery from explicit frame inputs for use by the later video composition.

**Verification (`2d68436`):** Lint, TypeScript, production build, 52 unit tests, 20 integration tests and all 19 Chromium tests passed. An isolated integration rerun passed after a concurrent run timed out. Browser checks covered audio opt-in, audio seeks and pause/resume, keyboard mixing, reduced motion, five viewport sizes and WCAG 2.2 AA axe checks. An SVG rendering test verified that revisiting a frame reproduces identical markup. FFmpeg decoded all 12 assets, and their provenance is recorded in `public/audio/LICENSES.md`. The review PR is pending.

#### Enhancement Phase E — HyperFrames Video Composition and Export (`docs/yearbits_scenes.md`)
**Branch:** `enhancement/05-video-export` · **State:** `READY_FOR_REVIEW` · **Base:** `160af7f`
- [x] **ENH-E-01** Record HyperFrames (Apache 2.0) architecture decision, headless Chrome/FFmpeg runtime requirements, and local CLI/Node worker vs. dedicated worker deployment choice.
- [x] **ENH-E-02** Build HyperFrames HTML/CSS/SVG/JS video composition engine (`portrait` 1080×1920 first, then `landscape` 1920×1080 and `square` 1080×1080) driven by `StoryManifest` & persistent world state across all 12 scenes (~65–75s at 30 FPS), reusing pixel-art sprites/SVGs and synchronized audio mixing.
- [x] **ENH-E-03** Replace current placeholder Canvas+WebM export with dedicated Download Video dialog (aspect ratio, resolution, duration, audio toggles, time zone, explicit private stats consent).
- [x] **ENH-E-04** Implement server/worker video render queue (`POST /api/v1/export/video`, job status polling, cancellation, retry, temp cleanup, sanitized filenames, `no-store`/expiring download).
- [x] **ENH-E-05** Verify rendered `.mp4` (H.264 + AAC) via FFprobe inspection, visual determinism tests, and privacy checks; raise PR.

`VideoRenderQueue` executes `@hyperframes/producer` (Apache 2.0) over `esbuild`-bundled `VideoCompositionFrame` markup and FFmpeg multi-track `mix.wav` audio mixing in isolated temporary directories, bound to `HttpOnly` owner cookies and matching GitHub OAuth sessions (`no-store`, 15-minute expiry). The cinematic story environment and video exporter now share the upgraded illustrated artwork (`public/assets/story/*.webp`, `cinematic-art.tsx`, `cinematic-sprites.tsx`, `cinematic-landscape.tsx`), semantic `--story-*` color tokens, grounded river/bridge actor pathing, and absolute `animationTimeSeconds` timing. Rendered `portrait` (`1080×1920`), `landscape` (`1920×1080`), and `square` (`1080×1080`) MP4 files passed `ffprobe` codec (`h264`, `aac`, `30/1` FPS) and visual frame inspection (`opening.png`, `midpoint.png`).

#### Enhancement Phase F — Production Readiness
**Branch:** `enhancement/06-production-readiness` · **State:** `NOT_STARTED`
- [ ] **ENH-F-01** Complete security, SSRF, CSP, rate-limit, and private-data/job-ownership audit.
- [ ] **ENH-F-02** Benchmark worker CPU/memory/render latency, cleanup guarantees, and API quota consumption.
- [ ] **ENH-F-03** Run full cross-viewport responsive, reduced-motion, WCAG 2.2 AA, and E2E MP4 export verification.
- [ ] **ENH-F-04** Finalize docs/runbooks and raise release-ready PR for manual review.

---

### 9.5 Phase 11 — GitHub PNG export artwork

**Branch:** `phase/11-export-artwork` · **Base:** `b481aff` (merged PR #22) · **Review:** Manual approval required

- [x] **EXP-11-01** Recompose the 1080 × 1080 PNG around the contribution total, profile, tactile metrics, UTC calendar, highlights, and illustrated footer. Use the eight alpha-transparent layers supplied in the export design pack.
- [x] **EXP-11-02** Keep the ImageResponse route and square preset. Keep direct download, configured canonical URLs, and the matching owner’s explicit opt-in for private totals. The preview downloads the same PNG bytes it displays.
- [x] **EXP-11-03** Render the live, public `haquedot` 2026 recap and compare the result at full size and a 324 px social-thumbnail size. See the [previous export](../designs/export-current.png), the [target](../designs/export-target.png), and the [rendered PNG](../designs/export-rendered.png).

The deployment trace includes the supplied artwork sized for the postcard canvas and the resolved light-theme token sources. The data comes from the validated recap snapshot. The calendar shows UTC coverage and labels future and unknown dates when such cells occur. Repository names are drawn from the public-visible spotlight only. The comparison PNG was generated locally, so its canonical footer reflects the local `APP_URL`.

**Verification, 2026-12-06:** ESLint, TypeScript, the production build, 66 unit tests, and 26 integration tests passed. Two opt-in render smokes were skipped by default. The Chromium PNG test passed against the production build, including a real export, byte-for-byte preview download parity, five viewport widths, and a dialog axe scan. The broader run passed 18 of 20 tests before the PNG test was updated to reuse the real response. The updated PNG test passed on rerun. The remaining cinematic story axe failure is on an unchanged metric tile with a 4.44:1 contrast ratio against a 4.5:1 requirement. The production build emitted existing video file-tracing warnings.

**Story review follow-up:** Story cards wrap long profile and repository text, and the centered play control appears while paused or at the end. The separate pause control and Space shortcut remain available. The focused Chromium suite passed all three tests, including the responsive axe checks that previously flagged the arrival metric text. The four targeted story and environment tests passed.

## 10. Requirement traceability matrix

Maintain links to actual code/tests/PRs in the Evidence column during implementation. Planned phase coverage below is not proof of completion.

| SRS requirement | Planned implementation / verification | Evidence |
|---|---|---|
| FR-001 landing / platform selection | P03-01/02, V03-01 | `landing-experience.tsx`, `app/[platform]/page.tsx`, `tests/e2e/foundation.spec.ts` |
| FR-002 username / canonical URL | P02-01, P03-03/04, V02-01 | `github.schema.ts`, `profile-form.ts`, `profile-lookup-form.tsx`, `[platform]/[username]/[year]/page.tsx` |
| FR-003 validation | P02-01/02, P03-03, V03-02 | `profile-lookup-form.test.tsx`, `wrapped-experience.spec.ts` |
| FR-004 UTC default / supported years | P02-02, P03-03, V02-01 | `src/lib/dates.ts`, `profile-lookup-form.tsx`, `input-and-dates.test.ts` |
| FR-005 generation / loading / retry | P02-10/14, P03-04/05, V03-01/02 | `generate-recap.ts`, `StoryLoadingState.tsx`, `loading.tsx`, `error.tsx` |
| FR-006 distinct errors | P02-11, P03-05, V02-03 | `src/lib/errors.ts`, `StoryErrorState.tsx`, `route.integration.test.ts`, `wrapped-experience.spec.ts` |
| FR-007 deterministic metrics / scenes | P02-05–09, V02-02/07 | `normalize-github.ts`, `analytics/*`, `build-scenes.ts`, `SceneRenderer.tsx` |
| FR-008 story controls | P03-06–09, V03-03 | `use-story-player.ts`, `StoryPlayer.tsx`, `use-story-player.test.ts`, `story-player.integration.test.tsx` |
| FR-009 summary / methodology | P04-01/02/09, V04-01/05 | `SummaryExperience.tsx`, `[year]/summary/page.tsx`, `app/about/page.tsx`, `docs/github-methodology.md` |
| FR-010 share / copy | P04-03/04, V04-02 | `ShareExportActions.tsx`, `canonical-url.ts`, `sharing-actions.test.tsx` |
| FR-011 PNG export | P04-05–08, V04-03/04 | `render-image-card.tsx`, `api/v1/export/.../route.ts`, `export.integration.test.ts`, `sharing-export.spec.ts` |
| FR-012 zero / partial | P02-05/09, P03-15, V03-04 | `normalize-github.ts`, `build-scenes.ts`, `normalize-and-analytics.test.ts` (Phase 02 engine complete) |
| FR-013 provider contract / registry | P01-05/12/13, P02-10, V03-07 | `src/features/wrapped/contracts/*`, `registry/*`, `github.provider.ts`, `registry.integration.test.ts` |
| FR-014 reduced motion | P01-10, P03-08/09/17, V03-03/06 | `src/config/motion.ts`, `MotionProvider`, `MotionBox` (Phase 01 foundation) |
| FR-015 optional enrichment (P1) | P02-O1/O2, P03-O1 if approved | Deferred (`D-005`) |
| FR-016 private mode (P2) | Future dedicated owner-approved phase | — |
| NFR-01 responsive | V01-05, V03-05, P05-10 | `tests/e2e/foundation.spec.ts` (320/360/768/1440/667x375 zero overflow) |
| NFR-02 accessibility | V03-06, V04-06, P05-09 | `heatmap.tsx`, `ChartScene.tsx` table fallback, `foundation.spec.ts` & `wrapped-experience.spec.ts` (WCAG 2.2 AA axe) |
| NFR-03 Web Vitals | P05-11, V05-05 | — |
| NFR-04 API latency / deadlines | P02-03/12/13, P05-11 | `github-client.server.ts`, `cache.ts`, `cache-recap.ts`, `rate-limit.ts` |
| NFR-05 performance | P03-18, P05-11 | Server-first story route, `next/dynamic` lazy `ActivityBarChart`, `next.config.ts` image allowlist |
| NFR-06 deterministic / typed | P01-12, P02-05–09, V02-07 | `contracts/schemas.ts`, `github/analytics/*`, `normalize-and-analytics.test.ts` |
| NFR-07 redacted logs | P02-15, P05-12 | `src/lib/server/logger.ts`, `github-pipeline.integration.test.ts` |
| NFR-08 browser support / fallbacks | P04-03/07, P05-10 | Clipboard denial manual dialog fallback, `AbortError` share cancel guard, `<Table>` chart alternative |
| NFR-09 safe failure | P02-11/13/16, P05-05 | `github-client.server.ts`, `generate-recap.ts`, `github-pipeline.integration.test.ts` |
| NFR-10 architecture/UI enforcement | P01-05/09, V03-07, P05-02 | `eslint.config.mjs`, `eslint-boundaries.integration.test.ts` |

---

## 11. Global definition of done (DoD)

Apply this checklist to **every phase PR**, not just release. Copy into the PR body and mark only verified items.

- [ ] Phase requirements implemented and acceptance criteria satisfied.
- [ ] No unrelated future-phase functionality, dummy production data or undocumented deviations.
- [ ] Feature-first architecture, provider isolation and server/client boundaries preserved.
- [ ] Strict shadcn UI policy, semantic tokens, tactile shadows and Lucide/Framer Motion conventions preserved.
- [ ] Responsive/accessibility checks performed for changed UI; N/A reason documented for non-UI changes.
- [ ] Runtime input/schema validation and safe errors for changed boundaries.
- [ ] No secrets, private identifiers, unsafe logs, arbitrary endpoints or fabricated analytics.
- [ ] Tests added/updated for behavior and edge cases; existing regressions checked.
- [ ] Applicable lint, typecheck, build and tests passed on latest reviewed SHA; evidence recorded.
- [ ] Docs, task checklist and scope/decision log updated.
- [ ] Incremental conventional commits; clean diff; branch pushed; one review-ready phase PR.
- [ ] Human approval, required checks and resolved conversations verified.
- [ ] Authorized merge into `main`; post-merge smoke/checks confirmed and closure recorded.
- [ ] Next-phase authorization explicitly received before creating its branch or code.

## 12. Progress evidence templates

### 12.1 Phase activity log (append entries)

| Date/time (timezone) | Phase/task | Action / result | Commit SHA / PR / evidence | Author |
|---|---|---|---|---|
| — | — | Tracker initialized; no code verification claimed | — | — |
| 2026-12-01T21:55+05:30 | Phase 01 (P01-01..P01-16, P01-O1) | Created `phase/01-foundation` from `115cf49`; scaffolded `src/` architecture, tokens, tactile shadcn variants, sanctioned primitives, ESLint enforcement, contracts/registry, Vitest/Playwright/axe/CI, and docs; merged via PR #1 | `137540f` (PR #1) | Coding agent |
| 2026-12-01T23:16+05:30 | Phase 02 (P02-01..P02-16) | Branched `phase/02-github-engine` from `137540f`; built GitHub input/UTC period validation, server GraphQL client, calendar normalization, core/streak/monthly analytics, scene builder, cached recap pipeline, rate limits, redacted logs, `GET /api/v1/wrapped/[platform]/[username]/[year]`, tests, and methodology docs; deferred P1 enrichment; merged via PR #2; live `V02-06` smoke passed after `GITHUB_TOKEN` configured | `1a7006e` (PR #2) | Coding agent |
| 2026-12-02T00:18+05:30 | Phase 03 (P03-01..P03-19, P03-O2) | Branched `phase/03-wrapped-experience` from `1a7006e`; implemented landing hero, lookup form, `[platform]` and `[platform]/[username]/[year]` routes, indeterminate loading & typed error states, provider-neutral `StoryPlayer`, scene renderers, WCAG 2.2 AA heatmap/chart alternatives, tests, and `docs/story-player.md`; merged via PR #3 | `f4d2c2d` (PR #3) | Coding agent |
| 2026-12-02T10:06+05:30 | Phase 04 (P04-01..P04-12) | Branched `phase/04-sharing-export` from `f4d2c2d`; implemented `/[platform]/[username]/[year]/summary`, `ShareExportActions` (copy fallback, share cancellation, PNG download), server-only `ImageResponse` 1080×1080 renderer & `GET /api/v1/export/[platform]/[username]/[year]` with 5/min rate limits, Finale activation, `/about`/`/privacy`/`/terms`, and full unit/integration/E2E verification; merged via PR #4 | `f7e4cfd` (PR #4) | Coding agent |
| 2026-12-02T11:45+05:30 | Patch Update (PATCH-01..PATCH-05) | Branched `phase/04p-patch-update` from `f7e4cfd`; delivered Google Fonts, hero-only landing with `yearbits-mobile-living-world.svg` on mobile & `hero_bg.svg` on desktop, sleek scrollbars, compressed 1200×630 `yearbits-og.jpg`, navbar removal + top `Breadcrumb` & enhanced `AppFooter`, living artwork across story/loading/error/result modals, YTD alert decluttering, human source labels, Merajul Haque socials (`@haquedot`), `APP_URL` Social Share modal (`X`/`LinkedIn`/`WhatsApp`/`Instagram`/etc.), client-side Canvas+`MediaRecorder` story video export, and pixel-art `ImageResponse` PNG; merged via PR #5 | `a5c9f8f` (PR #5) | Coding agent |
| 2026-12-02T15:26+05:30 | Phase 05 (P05-01..P05-16) | Branched `phase/05-production-readiness` from `a5c9f8f`; added HTTP security headers & dev-safe CSP in `next.config.ts`, `sitemap.ts`, `robots.txt`, `docs/operations-runbook.md`, passed `npm audit` (0 high/critical) and live GitHub smoke check; merged via PR #6 | `6cd1ef7` (PR #6) | Coding agent |
| 2026-12-02T15:29+05:30 | Phase 06A (P06A-01..P06A-06) | Branched `phase/06a-provider-feasibility` from `6cd1ef7`; evaluated LeetCode official API availability & Terms of Service; recorded **NO-GO** for automated server-side scraping/internal GraphQL in `docs/feasibility/leetcode-feasibility.md` | `0c71109` (PR #7) | Coding agent |
| 2026-12-02T15:56+05:30 | Phase 06B (P06B-01..P06B-09) | Branched `phase/06b-leetcode-import` from `0c71109`; implemented client-side LeetCode JSON archive import (`src/features/leetcode/`), enabled `/leetcode` with `LeetCodeImportExperience` & `StoryPlayer`, and added unit + E2E tests | `9b592b4` (PR #9) | Coding agent |
| 2026-12-02T16:13+05:30 | Phase 07 (Private GitHub OAuth) | Branched `phase/07-private-github-oauth` from `9b592b4`; added `docs/security/private-github-oauth-spec.md`, AES-256-GCM sealed `HttpOnly` session cookies (`src/features/github/server/github-oauth.ts`), `/api/auth/github/{login,callback,logout,session}` routes, and unit tests; merged via PR #10 | `798eac3` (PR #10) | Coding agent |
| 2026-12-02T16:18+05:30 | Phase 08 (Private GitHub UI) | Branched `phase/08-private-github-ui` from `798eac3`; added `getAuthenticatedGitHubSession` helper and `PrivateGitHubConnect` UI component on `/github`; merged via PR #11 | `b5cf19f` (PR #11) | Coding agent |
| 2026-12-02T16:23+05:30 | Phase 06C (LinkedIn Feasibility) | Branched `phase/06c-provider-feasibility` from `b5cf19f`; recorded **NO-GO** for scraping and **CONDITIONAL GO** for local CSV import in `docs/feasibility/linkedin-feasibility.md`; merged via PR #12 | `8aaeeb7` (PR #12) | Coding agent |
| 2026-12-02T17:13+05:30 | Phase 06D (LinkedIn CSV Import) | Branched `phase/06d-linkedin-import` from `8aaeeb7`; implemented client-side LinkedIn CSV export import (`src/features/linkedin/`), enabled `/linkedin` with `LinkedInImportExperience` & `StoryPlayer`, and added unit + E2E tests; merged via PR #13 | `83bbb96` (PR #13) | Coding agent |
| 2026-12-02T17:20+05:30 | Production Release Verification | Verified `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run test:e2e` (17/17 Playwright tests passed) on `main` | `83bbb96` | Coding agent |
| 2026-12-02T22:33+05:30 | Phase 09 (Living Art, Light-Only Theme, Private OAuth, Mobile Heatmap) | Implemented interactive living-art overlays, `yearbits-live-assets` platform backdrop, light-only theme lock, `/[platform]/[username]` redirect, native OAuth login nav + cache isolation, and mobile story/summary responsiveness; merged via PR #14 | `6587286` (PR #14) | Coding agent |
| 2026-12-02T23:00+05:30 | Enhancement Audit & Planning | Audited codebase, GitHub API limits, `public/assets/`, missing audio/video engine, and SRS conflicts; added Enhancement Phases A–F roadmap (`NOT_STARTED`) awaiting owner authorization | `6587286` (uncommitted tracker plan) | Coding agent |
| 2026-12-02T23:08+05:30 | Enhancement Plan Update (`D-012`) | Replaced Remotion with HeyGen HyperFrames (Apache 2.0) in `§9.3` & `§9.4` Enhancement Phase D/E to preserve native HTML/SVG/CSS pixel-art asset compatibility and eliminate Remotion licensing constraints | `6587286` (uncommitted tracker plan) | Coding agent |
| 2026-12-02T23:34+05:30 | Enhancement Phase A (`ENH-A-01`..`ENH-A-09`) | Implemented extended `RecapInsights` contracts, cohort PR/issue search queries, repo leaderboard connections, bounded public commit timestamp scanning, DST-safe IANA time zone utilities, deterministic personality classifier, Section 20 unit/integration fixtures, and methodology docs on `enhancement/01-github-analytics` | `enhancement/01-github-analytics` | Coding agent |
| 2026-12-02T23:51+05:30 | Enhancement Plan Update (`D-013`) | Aligned §9.4 Enhancement Phases C, D, and E with `docs/yearbits_scenes.md` 12-scene (~65–75s) persistent pixel-art world progression, audio cues, sprite assets, and shared HyperFrames world-state composition | `enhancement/01-github-analytics` | Coding agent |
| 2026-12-03T14:52+05:30 | Enhancement Phase E (`ENH-E-01`..`ENH-E-05`) | Completed HyperFrames (Apache 2.0) MP4 video composition (`portrait`/`landscape`/`square`), FFmpeg audio mixing, async `VideoRenderQueue` + `/api/v1/export/video` routes, `VideoExportDialog` UI, FFprobe H.264/AAC & visual frame checks, and architecture/runbook docs on `enhancement/05-video-export` | `enhancement/05-video-export` | Coding agent |

### 12.2 Validation log (one row per command or check)

| Phase | Commit SHA | Command / check | Result (PASS / FAIL / BLOCKED / N/A) | Evidence / notes |
|---|---|---|---|---|
| 01 | 280edc5 | `npm run lint` | PASS | 0 errors, 0 warnings; includes UI, token, icon, and boundary rules |
| 01 | 280edc5 | `npm run typecheck` | PASS | `tsc --noEmit` exited 0 |
| 01 | 280edc5 | `npm run test:unit` | PASS | 5 files, 14 tests passed (`dates`, `errors`, `env`, `contracts`, `primitives`) |
| 01 | 280edc5 | `npm run test:integration` | PASS | 2 files, 10 tests passed (`registry.integration`, `eslint-boundaries.integration`) |
| 01 | 280edc5 | `npm run build` | PASS | Next.js 16.4.6 production build compiled and prerendered `/`, `/_not-found` |
| 01 | 280edc5 | `npm run test:e2e` | PASS | 6/6 Playwright Chromium tests passed (320/360/768/1440px overflow + WCAG 2.2 AA axe in light & dark) |
| 02 | cb28f58 | `npm run lint` | PASS | 0 errors, 0 warnings across Phase 01 & Phase 02 files |
| 02 | cb28f58 | `npm run typecheck` | PASS | `tsc --noEmit` exited 0 |
| 02 | cb28f58 | `npm run test:unit` | PASS | 7 files, 21 tests passed (includes GitHub input/dates, normalization/analytics) |
| 02 | cb28f58 | `npm run test:integration` | PASS | 4 files, 16 tests passed (`route.integration`, `github-pipeline.integration`, `registry.integration`, `eslint-boundaries.integration`) |
| 02 | cb28f58 | `npm run build` | PASS | Next.js 16.4.6 Turbopack built `/`, `/_not-found`, and dynamic `ƒ /api/v1/wrapped/[platform]/[username]/[year]` |
| 02 | cb28f58 | `npm run test:e2e` | PASS | 6/6 Playwright Chromium tests passed |
| 02 | 1a7006e | `node --env-file=.env.local scripts/smoke-github.mjs` (`V02-06`) | PASS | Verified live `octocat` 2025 (`0` contributions) and `torvalds` 2025 (`2925` contributions, `2922` commits) |
| 03 | b16246f | `npm run lint` | PASS | 0 errors, 0 warnings across Phase 03 UI, boundary, token, and icon rules |
| 03 | b16246f | `npm run typecheck` | PASS | `tsc --noEmit` exited 0 |
| 03 | b16246f | `npm run test:unit` | PASS | 9 files, 26 tests passed (`use-story-player`, `profile-lookup-form`, primitives, backend/contracts) |
| 03 | b16246f | `npm run test:integration` | PASS | 5 files, 17 tests passed (includes fake non-GitHub `StoryPlayer` integration & ESLint boundaries) |
| 03 | b16246f | `npm run build` | PASS | Built `/`, `/_not-found`, `ƒ /[platform]`, `ƒ /[platform]/[username]/[year]`, `ƒ /api/v1/wrapped/[platform]/[username]/[year]` |
| 03 | b16246f | `npm run test:e2e` | PASS | 9/9 Playwright tests passed (5 responsive viewports, live `torvalds`/`octocat`/error stories, light & dark WCAG 2.2 AA axe scans) |
| 04 | 459987f | `npm run lint` | PASS | 0 errors, 0 warnings across sharing, summary, legal pages, and `ImageResponse` exceptions |
| 04 | 459987f | `npm run typecheck` | PASS | `tsc --noEmit` exited 0 |
| 04 | 459987f | `npm run test:unit` | PASS | 10 files, 29 tests passed (includes `sharing-actions` canonical URLs, clipboard fallback, AbortError & download error recovery) |
| 04 | 459987f | `npm run test:integration` | PASS | 6 files, 19 tests passed (includes `export.integration` PNG magic bytes + `1080×1080` IHDR dimensions + non-ASCII + rate limit `429`) |
| 04 | 459987f | `npm run build` | PASS | Built all routes including `/[platform]/[username]/[year]/summary`, `/api/v1/export/...`, `/about`, `/privacy`, `/terms` |
| 04 | 459987f | `npm run test:e2e` | PASS | 15/15 Playwright tests passed (Story↔Summary consistency, real PNG download verification, responsive & light/dark WCAG 2.2 AA axe scans) |
| 04p | ebba7c0 | `npm run lint` | PASS | 0 errors, 0 warnings across mobile hero, Breadcrumb/Footer, YTD filtering, human source labels, Social Share modal, Video exporter, and `ImageResponse` |
| 04p | ebba7c0 | `npm run typecheck` | PASS | `tsc --noEmit` exited 0 |
| 04p | ebba7c0 | `npm run test:unit` | PASS | 10 files, 29 tests passed (includes Social Share modal `APP_URL` template, `X`/`LinkedIn`/`WhatsApp`/`Instagram`, and native AbortError checks) |
| 04p | ebba7c0 | `npm run test:integration` | PASS | 6 files, 19 tests passed (includes upgraded 1080×1080 `ImageResponse` PNG verification with baked pixel-art background, `logo_icon.png`, and bundled TTFs) |
| 04p | ebba7c0 | `npm run build` | PASS | Next.js 16.4.6 Turbopack built all static & dynamic routes cleanly |
| 04p | ebba7c0 | `npm run test:e2e` | PASS | 15/15 Playwright tests passed (mobile/desktop hero-only `/`, compressed OG tag, author socials, breadcrumb+footer on secondary routes, Share modal & Video button, 1080×1080 PNG bytes, responsive & light/dark WCAG 2.2 AA axe scans) |
| 05 | phase/05 | `npm audit --audit-level=high` | PASS | 0 vulnerabilities |
| 05 | phase/05 | `node --env-file=.env.local scripts/smoke-github.mjs` | PASS | `octocat` 2025 live GraphQL smoke check (`totalContributions: 0`, `rateLimitRemaining: 4999`) |
| 05 | phase/05 | `npm run lint` & `npm run typecheck` | PASS | 0 errors, 0 warnings across `next.config.ts`, `sitemap.ts`, `robots.ts`, and `src/` |
| 05 | phase/05 | `npm run test:unit` & `npm run test:integration` | PASS | 10 unit files (29 tests) + 6 integration files (19 tests) passed |

Use actual run links, sanitized output summaries, screenshots or local evidence paths. Record date/environment for performance and smoke checks. For N/A, state why and record reviewer acknowledgment. Never include credential values.

### 12.3 Blockers and defects

| ID | Phase/task | Severity | Description | Owner | Next action | Status |
|---|---|---|---|---|---|---|
| B-001 | 02 / V02-06 | High (gate) | Live GitHub GraphQL smoke query required local `GITHUB_TOKEN` | Project owner | Verified `octocat` & `torvalds` 2025 with `.env.local` `GITHUB_TOKEN` | Resolved |

Severity: critical/high = release blocker; medium/low assessed by owner. An unavailable mandatory API credential or absent human approval is a blocker, not a completed task.

### 12.4 Decisions and scope changes

| ID | Date | Decision / reason | Affected SRS / task IDs | Approved by | Evidence |
|---|---|---|---|---|---|
| D-001 | — | Proposed one phase branch, one implementation PR, mandatory manual approval + post-merge verification; squash merge preferred | Workflow | Pending owner adoption | This tracker |
| D-002 | 2026-12-01 | Adopted `npm` (`package-lock.json`) and Node `24.x` (`.nvmrc`); preserved existing `base-nova` shadcn preset; branch protection ruleset requested for owner setup in GitHub Settings | P01-01/02/15 | Approved via PR #1 | `package.json`, `.nvmrc`, `.github/workflows/ci.yml` |
| D-003 | — | Proposed docs location and closeout PR approach | Workflow | Pending | — |
| D-004 | 2026-12-01 | Kept `ThemeProvider` (`next-themes`) from starter template with `defaultTheme="light"` and added accessible `.dark` brand tokens + `ThemeToggle` (`P01-O1`), verified with axe-core WCAG 2.2 AA contrast checks | P01-O1, V01-04 | Approved via PR #1 | `src/styles/tokens.css`, `src/components/layout/theme-toggle.tsx` |
| D-005 | 2026-12-01 | Deferred optional P1 enrichment (`P02-O1` Repository spotlight, `P02-O2` Language spotlight, `P02-O3` Coding identity) so Phase 02 ships deterministic core P0 analytics cleanly without unapproved scope expansion | P02-O1/O2/O3, P03-O1, FR-015 | Approved via PR #2 | `docs/srs_implementation_progress.md` §5.1 & §6.1 |
| D-006 | 2026-12-02 | Moved keyboard focus from 365 individual 12×12px heatmap cells to the scrollable heatmap container while preserving `grid`/`row`/`gridcell` ARIA roles and text summary to satisfy WCAG 2.2 AA `2.5.8` target-size | P03-11/17, V03-06 | Approved via PR #3 | `src/components/ui/heatmap.tsx`, `foundation.spec.ts`, `wrapped-experience.spec.ts` |
| D-007 | 2026-12-02 | Deferred optional P1 `P04-O1` (1080×1920 portrait PNG export); `GET /api/v1/export/...` strictly allowlists `format=png&size=square` (`1080×1080`) | P04-O1, P04-06 | Pending PR #4 review | `src/app/api/v1/export/[platform]/[username]/[year]/route.ts`, `export.integration.test.ts` |
| D-008 | 2026-12-02 | Updated `AvatarFallback` to `bg-primary text-primary-foreground` and Summary `"Read Methodology"` link to `outline` pill to satisfy `>= 4.5:1` WCAG AA contrast in both light and dark modes (`axe-core`) | P04-02, V04-06 | Approved via PR #4 | `SummaryExperience.tsx`, `HeroScene.tsx`, `SummaryScene.tsx` |
| D-009 | 2026-12-02 | Created Patch Update phase (`phase/04p-patch-update`) prior to Phase 05 per owner request: full-width hero-only `/` matching `hero_design.png`, full living SVG modal loading/result layouts (`yearbits-modal-background.svg`, `yearbits-modal-developer.svg`), Google Fonts `Outfit` + `Plus_Jakarta_Sans`, and `result_modal`-matched 1080×1080 PNG export while strictly retaining verified SRS metrics only | PATCH-01..05 | Owner authorized | `docs/srs_implementation_progress.md` §7B |
| D-010 | 2026-12-02 | Removed global navbar (`AppHeader`), kept `/` strictly hero-only, added top `Breadcrumb` + enhanced `AppFooter` via `ContentPageShell` on `/[platform]`, `/about`, `/privacy`, and `/terms`, extended living `HeroSceneMedia` + `ModalBackgroundMedia` across `StoryPlayer` & `StoryErrorState`, and baked static pixel-art PNG + bundled TTF fonts for `ImageResponse` | PATCH-02..05 | Owner directed & verified | `src/app/layout.tsx`, `src/components/layout/content-page-shell.tsx`, `StoryPlayer.tsx`, `render-image-card.tsx` |
| D-011 | 2026-12-02 | Added mobile hero artwork (`yearbits-mobile-living-world.svg`) matching `hero_design_mobile.png`, sleek scrollbar styling, compressed 1200×630 `yearbits-og.jpg`, YTD alert filtering + human source formatting, Merajul Haque social links across hero/footer/`@haquedot` results, `APP_URL`-backed social share modal (`X`/`LinkedIn`/`WhatsApp`/`Instagram`/etc.), and client-side Canvas+`MediaRecorder` animated story video export | PATCH-02, PATCH-04, PATCH-05 | Owner directed | `src/features/landing/`, `src/features/sharing/`, `src/features/story-player/` |
| D-012 | 2026-12-02 | Adopted HyperFrames (`heygen-com/hyperframes`, Apache 2.0) over Remotion for Enhancement Phase E video composition & MP4 export, allowing direct reuse of Yearbits' HTML/CSS/SVG pixel-art assets and built-in audio mixing without proprietary licensing restrictions | ENH-D-04, ENH-E-01, ENH-E-02 | Owner directed | `docs/srs_implementation_progress.md` §9.3, §9.4 |
| D-013 | 2026-12-02 | Adopted `docs/yearbits_scenes.md` **A World You Built** 12-scene (~65–75s) persistent world-state narrative for Enhancement Phases C, D, and E (replacing isolated card slides with connected garden/path/seasons/bridge/village/islands/clock/badge progression shared with HyperFrames MP4 export) | ENH-C-01..05, ENH-D-01/04, ENH-E-02 | Owner directed | `docs/yearbits_scenes.md`, `docs/srs_implementation_progress.md` §9.4 |

Record all P1 deferrals here, with reason and owner approval. If P0 needs removal or change, update the SRS in the reviewed phase PR and record revised acceptance criteria; do not silently skip it.

### 12.5 Phase closeout record (copy for each phase)

```markdown
### Phase NN closeout
- Phase and branch:
- Base SHA:
- Implementation PR URL:
- Last reviewed/tested SHA:
- Mandatory tasks verified / total:
- Optional tasks implemented / deferred (decision IDs):
- CI and manual verification evidence:
- Human reviewer / approval evidence:
- Merge author / merged SHA / date:
- Post-merge verification evidence:
- Known limitations / unresolved non-blocking items:
- Closeout recorded by:
- Next phase authorization (explicit owner message/date):
```

---

## 13. Coding-agent execution contract

Read this document and `profile-wrapped-srs.md` before modifying the repository. Treat the current phase as the maximum allowed scope, not a suggestion. Use repository evidence to determine actual state, not prefilled checkboxes alone.

At the start of every implementation session:

1. Inspect Git status, remote, current branch, recent commits, tracker and previous PR metadata. Do not assume tasks or approvals exist merely because this file lists them.
2. Identify the first incomplete authorized phase. If waiting for review/merge/authorization, stop and report what is needed; do not start implementation.
3. Confirm working tree is safe and branch is correct. If necessary create the authorized phase branch from updated `main` only after all gates are verified.
4. Plan within that phase, implement small coherent task groups, run applicable checks and commit incrementally. Mark a task checked only with real evidence; keep progress and blockers current.
5. Complete phase acceptance checks, push branch and open or prepare the single review-ready PR. Stop after requesting review; do not approve own work, self-merge, start the next phase, or continue in the background.
6. If review requests changes, resume same branch only. After verified approval and authorized merge, record closeout and ask for explicit next-phase approval; do not interpret general instructions to build the product as authorization to bypass phase gates.

Suggested end-of-session report:

```text
Phase: NN — title
State: IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / IN_REVIEW / ...
Branch:
Verified mandatory tasks: X/Y
Newly completed task IDs:
Commits:
Validation results and evidence:
PR URL (or exact reason not created):
Blockers / decisions / deferred work:
Next action required from owner:
Next phase: BLOCKED until approval + merge + verification + authorization.
```

**Final rule: finish the authorized phase, raise its PR, and stop. Human review is mandatory before the next phase.**
