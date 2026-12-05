# Profile Wrapped — Software Requirements Specification

**Version:** 1.0.0  
**Status:** Proposed implementation baseline  
**Product name:** Profile Wrapped (working name)  
**Initial release:** GitHub Wrapped  
**Architecture:** Feature-first modular Next.js application  
**Reference:** https://githubunwrapped.com  
**Brand palette:** https://colorhunt.co/palette/eaebd0da6c6ccd5656af3e3e

## 1. Product overview

Profile Wrapped turns annual activity from digital profiles into personalized, animated, interactive and shareable year-in-review stories. GitHub is the first integration; future integrations may include LeetCode, LinkedIn, X and Instagram. The core product must never assume that a provider has commits, repositories or followers. Each provider owns its own data acquisition, metric definitions, analytics and story composition. Shared rendering, navigation, caching, validation, export and design primitives are reused.

**Proposed tagline:** One place. Every profile. Your entire year.

### 1.1 Objectives
- Generate an accurate recap from a GitHub username and a selected calendar year without requiring visitor authentication in the public MVP.
- Present data as an engaging sequential story, a compact summary, and downloadable share cards.
- Make new integrations additive: adding a provider must not require rewriting the GitHub feature or story player.
- Support low-activity accounts, incomplete years, API limitations, and inaccessible data honestly.
- Deliver responsive, accessible, performant interfaces with a unified tactile design language.

### 1.2 Scope and priorities
| Capability | Priority |
|---|---|
| Landing, platform selection, username, year, validation | P0 |
| GitHub public-visible activity using authenticated server-side API | P0 |
| Annual contribution stats, streaks, monthly distribution, narrative scenes | P0 |
| Story playback, keyboard/touch navigation, pause, reduced motion | P0 |
| Summary, shareable URL, static PNG download | P0 |
| Caching, rate limits, privacy controls, observability | P0 |
| Optional repository and primary-language insights | P1 |
| Theme toggle (light/dark) | P1 |
| Owner-authenticated private recap, immutable published snapshots | P2 |
| Video export, combined multi-platform recap, account dashboard | P2 |
| LeetCode, LinkedIn, X, Instagram providers | P2, subject to data access |

P0 = release blocker; P1 = next iteration; P2 = future. No database, user accounts, AI API, scraping, paid plans or video-render infrastructure is required for P0. Use persistent shared cache for a production deployment; it is not a user account database.

## 2. Technology and project standards

| Layer | Technology |
|---|---|
| Framework | Next.js App Router (16.x baseline), React, strict TypeScript |
| UI | Official shadcn/ui registry, one consistent preset/primitive implementation |
| CSS | Tailwind CSS v4 and semantic CSS custom properties |
| Animation | Framer Motion (`framer-motion`), MotionConfig and reusable motion primitives |
| Icons | `lucide-react` (package name), no alternate icon libraries |
| Validation | Zod for API contracts, env, provider payloads and inputs |
| Forms | React Hook Form + shadcn Field/Input/Select where useful |
| Charts | shadcn Chart (Recharts underneath); shared heatmap primitive |
| Data | GitHub GraphQL API, narrow server-only credentials |
| Cache / throttling | Redis-compatible shared store in production; in-memory implementation for local tests only |
| PNG export | Next.js ImageResponse / @vercel/og; dedicated static export template |
| Testing | Vitest, React Testing Library, Playwright, axe |
| Deployment | Node-compatible Next.js hosting, e.g. Vercel |

Use compatible pinned versions and one package manager/lockfile. Prefer server components; client components only for interactive forms, playback, motion, browser sharing and charts. Do not introduce global state libraries unless requirements justify them. No raw upstream responses or API keys in client bundles.

## 3. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | Home presents product purpose, GitHub CTA, and disabled coming-soon platforms. | P0 |
| FR-002 | Accept GitHub username or canonical https://github.com/{username} profile URL; normalize case for cache keys. | P0 |
| FR-003 | Validate username syntax and year on client and server; reject repository URLs, unsupported domains and future years. | P0 |
| FR-004 | Default to current UTC year; allow past years within configured supported range. | P0 |
| FR-005 | Generation resolves canonical profile, then retrieves annual contribution data, with accessible loading and retry states. | P0 |
| FR-006 | Report nonexistent accounts, inaccessible data, upstream failures and throttling distinctly. | P0 |
| FR-007 | Build deterministic metrics and scenes from validated data. | P0 |
| FR-008 | Show animated story with previous/next, pause/resume, restart, progress, keyboard and swipe navigation. | P0 |
| FR-009 | Provide summary view with metrics, period, coverage and methodology. | P0 |
| FR-010 | Share canonical live recap URL, copy link, and invoke native share where supported. | P0 |
| FR-011 | Download a public-safe recap PNG. A matching authenticated GitHub owner may explicitly opt into a private download with authorized aggregate contribution totals. Public exports exclude private data, and both scopes retain coverage disclosures. | P0 |
| FR-012 | Generate zero-activity and partial-coverage stories without invented metrics. | P0 |
| FR-013 | Add providers through typed registry and adapter contract; unsupported provider routes show coming-soon or 404. | P0 |
| FR-014 | Respect reduced-motion preference and keep user in control of playback. | P0 |
| FR-015 | Provide optional sampled repository/language insights with clear labels and coverage. | P1 |
| FR-016 | Add owner-authenticated private mode only after dedicated consent/security design. | P2 |

### 3.1 User flow
Home → select GitHub → enter username → select year → validate → navigate to canonical recap route → load cached or fetch provider data → normalize → derive metrics → assemble story → view scenes → summary → copy link/download PNG/replay.

Loading must reflect real stages, not invented completion percentages. Use indeterminate spinner/skeleton if progress cannot be measured. Provide retry, back, cancel navigation, keyboard focus and readable error messages. A successful core response with failed optional data renders a usable recap with optional scenes omitted.

### 3.2 Pages and URLs
| Route | Purpose |
|---|---|
| `/` | Landing, supported platforms, explanation, FAQ, CTA |
| `/github` | GitHub generation form, sample preview, year selection |
| `/github/[username]/[year]` | Canonical story page; direct reload and deep link |
| `/github/[username]/[year]/summary` | Accessible static recap and share controls |
| `/about` | Product and data methodology |
| `/privacy` | Collection, retention, visibility and deletion contact |
| `/terms` | Terms, attribution and acceptable use |
| `/{provider}` | Dynamic provider landing; future providers disabled by registry |

Implement routes as `[platform]` where possible; static legal routes take precedence. Normalize and redirect alternate username casing to canonical login. On story route, playback does not push browser history per frame. Recap pages are noindex by default to limit unsolicited indexing. Public live links re-fetch/cache the selected period and may change; they are not immutable snapshots.

## 4. GitHub feature

### 4.1 Data acquisition
Use `https://api.github.com/graphql` via a server-only client. Use a dedicated least-privilege credential validated for public-profile queries; do not request private-repo scopes for MVP. Fetch profile and calendar in a bounded query; optional enrichment is a separate request. Validate GraphQL responses and inspect `errors` even for HTTP 200. Respect provider rate headers and pagination. Do not use the REST Events feed for annual coverage (limited recent history). Do not use HTML scraping or contribution image scraping.

```graphql
query GithubWrapped($login: String!, $from: DateTime!, $to: DateTime!) {
  rateLimit { cost remaining resetAt }
  user(login: $login) {
    login name avatarUrl url createdAt
    contributionsCollection(from: $from, to: $to) {
      startedAt endedAt
      totalCommitContributions totalIssueContributions
      totalPullRequestContributions totalPullRequestReviewContributions
      totalRepositoryContributions restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}
```

This query is a proposed baseline, not a live-tested request. Use GraphQL codegen/schema checks and integration tests before release. Optional enrichment uses `commitContributionsByRepository(maxRepositories: N)` with per-repo contribution totals and primaryLanguage, explicitly filtering private/internal repositories and marking incomplete sampling. Do not assume `maxRepositories` returns a comprehensive ranking. Do not send repo names unless public.

### 4.2 Period and coverage rules
- Calendar years use UTC boundaries, January 1 through December 31. `to` is inclusive for GitHub, so pass end-exclusive minus 1 ms, capped at request time; normalize/filter returned dates to selected range. If the provider rejects a range or exposes incomplete boundary days, split into safe chunks and deduplicate dates; never sum overlapping windows.
- Current-year recaps display `Year to date • through YYYY-MM-DD` and a generation timestamp. Future days are not rendered as inactive.
- For profiles created during the selected year, streak/active-rate eligibility begins on the later of January 1 or account creation date. For pre-account years, show an explicit no-account-in-period message.
- Deduplicate calendar dates; missing expected dates represent unknown coverage, not automatically zero. When a complete calendar has explicit zero counts, those are inactive days.
- Calendar total is authoritative for GitHub calendar contribution count; do not add restricted counts or sum event categories to recreate it. API category totals and calendar counts may differ under visibility rules. Only expose anonymous restricted counts if GitHub exposes them publicly and they are verified not to leak private details.
- Public-visible activity is not a complete record of every commit or branch. Do not claim lines written, hours worked, private repository details, yearly stars/follower growth, or global percentile without appropriate historical data.

### 4.3 Metrics definitions
| Metric | Definition / source |
|---|---|
| Annual contributions | `contributionCalendar.totalContributions` for requested period; flag discrepancies with valid daily sums |
| Commit contributions | `totalCommitContributions`, not all Git commits |
| Pull requests opened | `totalPullRequestContributions`, not merged PRs |
| Issues opened | `totalIssueContributions` |
| PR reviews | `totalPullRequestReviewContributions` |
| Repositories created | `totalRepositoryContributions`, labeled as GitHub repository contributions |
| Active days | Count observed dates with contributionCount > 0 |
| Longest streak | Longest run of consecutive observed positive dates; unknown dates break runs and downgrade certainty |
| Ending streak | Consecutive positive dates ending on selected period's final observed day; zero if that day is inactive |
| Consistency | Active days / eligible elapsed days × 100, only when full required coverage is present |
| Monthly activity | Sum daily counts by YYYY-MM; distinguish future/unobserved months |
| Busiest month/day | Maximum nonzero monthly/daily count; earliest date wins ties, or show tied labels |
| Favorite weekday | Weekday with greatest observed contributions, not average productivity |
| Repository spotlight (P1) | Highest recorded commit contribution total among fetched visible repositories |
| Language spotlight (P1) | Primary languages of sampled contributed repositories weighted by recorded commit contributions; not actual lines or time coded |

For incomplete data, do not imply exact annual extrema or streaks; label as observed/partial or suppress. Never substitute unknown with zero. No invented global ranking, sentiment, or comparative skill assessment. All derived analytics are pure functions with deterministic tie-breaking and tests.

### 4.4 Storyboard
| Scene | Narrative | Data / interaction |
|---|---|---|
| 01 Welcome | Your year in code | Avatar, username, year, start CTA |
| 02 Impact | Look what you built | Annual contribution count, animated counter |
| 03 Activity | Every day adds up | Calendar heatmap with accessible text summary |
| 04 Consistency | You kept showing up | Active days, consistency when covered |
| 05 Streak | One day at a time | Longest streak, date span |
| 06 Peak | Your busiest month | Monthly bar chart, busiest month |
| 07 Collaboration | Building together | PRs, issues, reviews, commits |
| 08 Repositories | Your repo spotlight | Optional, sampled public repo data |
| 09 Languages | Your code ecosystem | Optional, weighted primary-language proxy |
| 10 Identity | Your coding style this year | Optional deterministic playful label, not skill rating |
| 11 Finale | That's your year | Compact stats, share, download, replay |

Skip unavailable optional scenes. Zero activity: welcome, honest no-visible-activity scene, finale. Pre-account: explain unavailable period and offer another year. Story identity is optional, explainable and never negative; use neutral labels such as Consistent Builder or Collaboration Enthusiast based on versioned rules. No AI required.

## 5. Feature-first architecture

```text
src/
├── app/                           # Routing and composition only
│   ├── (marketing)/
│   │   ├── page.tsx
│   │   ├── about/page.tsx
│   │   ├── privacy/page.tsx
│   │   └── terms/page.tsx
│   ├── (wrapped)/
│   │   └── [platform]/
│   │       ├── page.tsx
│   │       └── [username]/[year]/
│   │           ├── page.tsx
│   │           ├── loading.tsx
│   │           ├── error.tsx
│   │           └── summary/page.tsx
│   ├── api/v1/wrapped/[platform]/[username]/[year]/route.ts
│   ├── api/v1/export/[platform]/[username]/[year]/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── not-found.tsx
├── features/
│   ├── landing/
│   │   ├── components/
│   │   └── index.ts
│   ├── wrapped/                   # Provider-neutral orchestration
│   │   ├── contracts/
│   │   │   ├── provider.ts
│   │   │   ├── recap.ts
│   │   │   ├── scene.ts
│   │   │   └── schemas.ts
│   │   ├── registry/
│   │   │   ├── platforms.ts       # Client-safe metadata
│   │   │   └── providers.server.ts
│   │   ├── server/
│   │   │   ├── generate-recap.ts
│   │   │   └── cache-recap.ts
│   │   ├── components/
│   │   │   ├── platform-selector.tsx
│   │   │   ├── profile-form.tsx
│   │   │   └── year-selector.tsx
│   │   └── index.ts
│   ├── github/                    # Vertical feature slice
│   │   ├── api/
│   │   │   ├── github-client.server.ts
│   │   │   ├── queries.ts
│   │   │   └── github-response.schema.ts
│   │   ├── analytics/
│   │   │   ├── contributions.ts
│   │   │   ├── streaks.ts
│   │   │   ├── monthly-activity.ts
│   │   │   └── coding-identity.ts
│   │   ├── domain/
│   │   │   ├── github.types.ts
│   │   │   ├── github.schema.ts
│   │   │   └── normalize-github.ts
│   │   ├── server/
│   │   │   └── github.provider.ts
│   │   ├── scenes/
│   │   │   ├── build-scenes.ts
│   │   │   └── github-scene-metadata.ts
│   │   ├── components/
│   │   ├── __tests__/
│   │   └── index.ts
│   ├── leetcode/                  # Add when access validated
│   ├── linkedin/
│   ├── twitter/
│   ├── instagram/
│   ├── story-player/
│   │   ├── components/
│   │   │   ├── story-player.tsx
│   │   │   ├── scene-renderer.tsx
│   │   │   ├── story-progress.tsx
│   │   │   └── playback-controls.tsx
│   │   ├── hooks/use-story-player.ts
│   │   ├── scenes/               # Generic hero/metric/chart/summary
│   │   └── index.ts
│   ├── sharing/
│   │   ├── components/
│   │   ├── server/render-image.tsx
│   │   └── index.ts
│   └── settings/
├── components/
│   ├── ui/                       # shadcn + sanctioned primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── avatar.tsx
│   │   ├── chart.tsx
│   │   ├── stack.tsx
│   │   ├── flex.tsx
│   │   ├── grid.tsx
│   │   ├── container.tsx
│   │   ├── heading.tsx
│   │   ├── text.tsx
│   │   ├── motion-box.tsx
│   │   └── heatmap.tsx
│   └── layout/
│       ├── app-header.tsx
│       └── app-footer.tsx
├── lib/
│   ├── server/
│   │   ├── env.ts
│   │   ├── cache.ts
│   │   ├── rate-limit.ts
│   │   ├── logger.ts
│   │   └── http.ts
│   ├── dates.ts
│   ├── errors.ts
│   └── utils.ts
├── config/
│   ├── app.ts
│   ├── limits.ts
│   └── motion.ts
└── styles/
    ├── tokens.css
    ├── tactile.css
    └── motion.css
public/
tests/e2e/
components.json
.env.example
eslint.config.mjs
```

Future folders above are architectural placeholders; do not create empty implementations or fake data providers. Import direction: app → feature public entry points → shared contracts/UI/lib; provider implementation → contracts/shared lib. Registry wires provider implementations to the engine; engine receives provider through injection/lookup and never imports GitHub directly. Provider modules cannot import each other. Avoid circular imports from feature barrels; server-only entry points remain separate from client-safe barrels. Route handlers and server pages call the same service directly, not HTTP loopback. Mark API clients, registry and secrets `server-only`.

## 6. Provider contracts and recap model

```ts
export type PlatformId = 'github' | 'leetcode' | 'linkedin' | 'twitter' | 'instagram';
export type Coverage = 'complete' | 'partial' | 'unavailable';
export interface Period {
  year: number;
  start: string;
  endExclusive: string;
  asOf: string;
  timezone: 'UTC';
  isYearToDate: boolean;
}
export interface RecapRequest {
  platform: PlatformId;
  username: string;
  period: Period;
  visibility: 'public';
}
export interface Metric {
  id: string;
  label: string;
  value: number | string | null;
  unit?: string;
  coverage: Coverage;
  source: string;
  definition: string;
}
export interface PublicProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  profileUrl: string;
}
export type Scene =
  | { id: string; kind: 'hero'; title: string }
  | { id: string; kind: 'metric'; title: string; metricIds: string[] }
  | { id: string; kind: 'chart'; title: string; seriesId: string }
  | { id: string; kind: 'message'; title: string; description: string }
  | { id: string; kind: 'summary'; title: string; metricIds: string[] };
export interface Recap {
  schemaVersion: 1;
  algorithmVersion: string;
  platform: PlatformId;
  profile: PublicProfile;
  period: Period;
  coverage: Coverage;
  generatedAt: string;
  metrics: Metric[];
  series: Record<string, { label: string; points: { x: string; y: number | null }[] }>;
  scenes: Scene[];
  warnings: string[];
}
export interface WrappedProvider<Raw, Normalized> {
  readonly id: PlatformId;
  normalizeUsername(input: string): string;
  fetch(request: RecapRequest): Promise<Raw>;
  normalize(raw: Raw, request: RecapRequest): Normalized;
  buildRecap(data: Normalized, request: RecapRequest): Recap;
}
```

This is an illustrative typed boundary, not final code. Extend scene discriminated union with heatmap, breakdown and other generic schemas as needed. Use runtime Zod schemas at external boundaries. Data model must be serializable; no JSX/functions in API responses. Prefer generic scene types; custom scene renderers may register by capability without hardwiring a provider into the player. Server registry exposes a uniform `generate(request)` wrapper around generic adapters to avoid unsafe type assertions in heterogeneous registry.

### 6.1 How to integrate another platform
1. Validate official access, terms, historical range, consent, pricing and retention. Define data capability matrix.
2. Add platform metadata (enabled, icon, auth mode, year support).
3. Implement provider-specific API client, runtime schema, normalization and pure analytics under `features/<platform>/`.
4. Map its metrics into shared recap and scene contracts; register it server-side.
5. Add tests, error mapping, fixtures, data disclosures and platform-specific route copy. Enable only after acceptance checks pass.

## 7. API, caching and security

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/wrapped/:platform/:username/:year` | Return sanitized recap or structured error; no account mutation |
| `GET /api/v1/export/:platform/:username/:year?format=png&size=square` | Render public recap image; allowlist supported sizes |

Example error: `{ "error": { "code": "PROVIDER_RATE_LIMITED", "message": "GitHub is temporarily busy. Try again later.", "retryable": true, "requestId": "..." } }`. HTTP mapping: 400 invalid input/year; 404 user/platform missing or disabled; 403 explicit provider access denial when known; 429 application/upstream throttle (Retry-After when available); 502 malformed/upstream failure; 503 temporary unavailability; 504 timeout. Partial results return 200 with warnings and per-metric coverage. Distinguish unknown visibility from true zero. Never leak upstream secrets/error bodies.

Cache key: `wrapped:v1:{algorithmVersion}:{platform}:{normalizedUsername}:{year}:public`. Suggested current-year TTL 1 hour, historical TTL 24 hours, negative not-found TTL 5 minutes; adjust by traffic and provider terms. Cache sanitized normalized recap only, not arbitrary raw upstream responses or credentials. Shared store required for distributed deployments. Coalesce concurrent identical requests, bound lock lifetime, add jitter and bounded retries for transient failures, honor reset/retry headers. Never retry invalid input or exhausted quotas blindly. Avoid caching failures as successful zero. On stale fallback display last-updated time and warning. Purge on legitimate removal request; no permanent snapshots in MVP.

Security: validate environment at boot, use Zod schemas, server-only credential, HTTPS, CSP and restrictive remote avatar host allowlist, escape user text, reject arbitrary URL fetches/redirects, bound response size and query cost, rate-limit per client and globally (e.g., 10 generations/minute and 5 exports/minute initial configurable budgets), redact logs, avoid untrusted HTML, disable profile scraping, and prevent cache poisoning. Use trusted platform metadata for endpoint construction. No credential, private identifier, email, token, or raw provider error in API payload or export. Document privacy and contact for cache removal. Optional authenticated mode must use owner consent, minimal scopes, token encryption, revocation, private cache namespaces, explicit share confirmation and default no public publishing; separate security review required.

```dotenv
GITHUB_TOKEN=
APP_URL=http://localhost:3000
CACHE_REDIS_URL=
CACHE_REDIS_TOKEN=
WRAPPED_MIN_YEAR=2008
WRAPPED_CURRENT_TTL_SECONDS=3600
WRAPPED_HISTORICAL_TTL_SECONDS=86400
WRAPPED_GENERATION_LIMIT_PER_MINUTE=10
```

All secrets unprefixed by `NEXT_PUBLIC_`. Cache provider variables can be adapted to selected vendor. Do not commit populated `.env` files.

## 8. UI/UX and tactile design system

### 8.1 Palette and semantic tokens
Exact brand anchors: cream `#EAEBD0`, coral `#DA6C6C`, red `#CD5656`, deep red `#AF3E3E`. Additional neutral colors below are proposed derivations; validate accessibility and tune as needed. Brand coral/red can be decorative; use deep red or a darker semantic foreground for readable text. Avoid pure white text on lighter red/coral when contrast fails.

```css
/* styles/tokens.css */
:root {
  --brand-cream: #eaebd0;
  --brand-coral: #da6c6c;
  --brand-red: #cd5656;
  --brand-deep-red: #af3e3e;
  --background: var(--brand-cream);
  --foreground: #29251f;
  --card: #f5f5e3;
  --card-foreground: var(--foreground);
  --popover: var(--card);
  --popover-foreground: var(--foreground);
  --primary: var(--brand-deep-red);
  --primary-foreground: #ffffff;
  --secondary: #dedfc4;
  --secondary-foreground: var(--foreground);
  --muted: #e1e2c9;
  --muted-foreground: #575447;
  --accent: #f0d0c1;
  --accent-foreground: #702626;
  --destructive: #8e2929;
  --destructive-foreground: #ffffff;
  --border: #cacbb3;
  --input: #aaa98e;
  --ring: var(--brand-deep-red);
  --chart-1: var(--brand-deep-red);
  --chart-2: var(--brand-red);
  --chart-3: var(--brand-coral);
  --chart-4: #776b56;
  --chart-5: #9a6c47;
  --radius: 0.75rem;
  --shadow-light: rgb(255 255 255 / 0.60);
  --shadow-dark: rgb(58 37 27 / 0.16);
  --shadow-elevation: rgb(58 37 27 / 0.12);
  --shadow-brand-light: rgb(255 255 255 / 0.24);
  --shadow-brand-dark: rgb(65 10 10 / 0.32);
}
.dark {
  --background: #231d1c;
  --foreground: #f3eddf;
  --card: #302625;
  --card-foreground: var(--foreground);
  --popover: var(--card);
  --popover-foreground: var(--foreground);
  --primary: var(--brand-coral);
  --primary-foreground: #251b1b;
  --secondary: #3c302e;
  --secondary-foreground: var(--foreground);
  --muted: #3a302d;
  --muted-foreground: #c6b9ad;
  --accent: #513433;
  --accent-foreground: #f5d7d2;
  --destructive: #e78989;
  --destructive-foreground: #251b1b;
  --border: #5c4945;
  --input: #88716a;
  --ring: var(--brand-coral);
  --chart-1: #ed8f8f;
  --chart-2: #d87777;
  --chart-3: #f1b7ae;
  --chart-4: #c5b39a;
  --chart-5: #cba282;
  --shadow-light: rgb(255 255 255 / 0.08);
  --shadow-dark: rgb(0 0 0 / 0.34);
  --shadow-elevation: rgb(0 0 0 / 0.28);
}
```

Map semantic colors with Tailwind v4 `@theme inline` (e.g. `--color-background: var(--background)`) and retain the full installed shadcn token set. Define any sidebar, status, heatmap and focus tokens centrally before use. No hardcoded hex, rgba, arbitrary brand Tailwind values, or duplicated design tokens in feature components. Charts require labels/legend, not color-only encoding.

### 8.2 Tactile shadow utilities
```css
/* styles/tactile.css */
@utility shadow-tactile {
  box-shadow: inset 0 1px 1px var(--shadow-light),
              inset 0 -2px 2px var(--shadow-dark),
              0 2px 5px var(--shadow-elevation);
}
@utility shadow-tactile-inset {
  box-shadow: inset 0 2px 3px var(--shadow-dark),
              inset 0 -1px 1px var(--shadow-light);
}
@utility shadow-tactile-primary {
  box-shadow: inset 0 1px 1px var(--shadow-brand-light),
              inset 0 -2px 2px var(--shadow-brand-dark),
              0 2px 5px var(--shadow-elevation);
}
@utility shadow-tactile-flat {
  box-shadow: none;
}
```

Apply using central shadcn variants: primary/secondary buttons = tactile raised; inputs and selected controls = inset; cards = restrained tactile; dialogs = subtle depth; disabled = flat with clear state; hover = subtle elevation; active = pressed inset plus ≤1px movement; focus = visible ring independent of shadow. Never clip focus outline. Use 8/12/16px radius scale and 4px spacing grid. Typography: Geist or another clean sans via next/font, tabular numerals for counters, responsive headings. No excessive gradients, glassmorphism, heavy shadows or gratuitous animations.

### 8.3 Strict shadcn policy
All feature-level visual UI uses official shadcn components and reusable shadcn-styled primitives built under `components/ui`. No raw intrinsic JSX tags (`div`, `span`, `button`, `input`, `h1`, `a`, `motion.div`, etc.) in pages/features/layouts. Actual DOM markup is unavoidable and is isolated in approved primitives and framework root layout (`html`, `body`), library-generated markup, and server-only ImageResponse renderer (which needs supported HTML/CSS). The export renderer is not interactive application UI. Use `Button`, `Input`, `InputGroup`, `Field`, `Select`, `Card`, `Avatar`, `Badge`, `Tabs`, `ToggleGroup`, `Dialog`, `Sheet`, `Alert`, `Skeleton`, `Spinner`, `Progress`, `Tooltip`, `DropdownMenu`, `Separator`, `NavigationMenu`, `Sonner`, and Chart as appropriate. Where no registry component exists, build a sanctioned `Stack`, `Flex`, `Grid`, `Container`, `Heading`, `Text`, `AppLink`, `MotionBox`, `Heatmap` primitive with semantic roles and forwarded props/ref. Wrap existing shadcn components with motion.create only in approved motion primitives. Enforce via ESLint custom/no-restricted-syntax rules and CI, with narrowly scoped exceptions. Do not use a Button instead of a semantic link; implement link composition in UI primitives.

### 8.4 Layout requirements
- Landing: slim header with logo/navigation/theme toggle (if enabled), centered headline, short copy, platform cards with only GitHub active, compact generation form, sample recap preview marked demo, FAQ and footer. No misleading enabled future platform buttons.
- GitHub form: avatar/profile URL support, year selector, inline errors, primary CTA and privacy note. Mobile stacks fields; desktop uses compact row where readable.
- Story: immersive 9:16-friendly centered canvas within responsive shell; segmented progress, platform/year, visible pause and previous/next, exit to summary. Maintain readability in landscape and short viewports; no essential content cropped. Use shadcn cards and primitives, not raw markup.
- Summary: profile header, metric grid, chart, heatmap, notes, copy/download/replay. Use semantic headings and mobile one-column layout, then 2–3 columns at larger breakpoints.
- Export: square 1080×1080 and portrait 1080×1920 templates (square P0; portrait P1), legible text and brand colors, no controls, date/coverage and optional attribution. ImageResponse uses dedicated compatible markup and shared data/token constants; it does not capture arbitrary DOM or execute Framer Motion.

### 8.5 Motion and player
Use `MotionConfig reducedMotion="user"`, AnimatePresence and shared transition presets. Scene transitions are 250–450ms, stagger is 50–90ms, and counters take at most 1.2s. GitHub cinematic stories autoplay on load with audio enabled. If browser policy blocks sound, a keyboard or pointer interaction enables it. Pause while the tab is hidden, a dialog is open, or the user pauses. Keep timers stable during unrelated renders, clamp scene indexes, and clear timers on unmount. Support arrows and space outside editable controls and allow touch swipe without blocking vertical scroll. All controls are labeled, focus-visible, and accessible. Reduced motion uses static final values and disables autoplay by default. The summary works without animation.

## 9. Future provider feasibility

| Provider | Candidate metrics | Access risk / requirement |
|---|---|---|
| LeetCode | Solved problems by difficulty, submission days, contest participation | Official supported annual access not verified; investigate allowed APIs or user-provided export. Do not rely on undocumented GraphQL without permission/terms review. |
| LinkedIn | Posts, reactions, impressions | Member consent and appropriate approved API access; historical availability must be confirmed. |
| X | Posts, replies, engagement | API tier, costs, permissions and timeline history vary; archive upload is a potential fallback after policy review. |
| Instagram | Posts, reels, reach, engagement | Professional account insights generally require consent and eligible permissions; history and consumer account access may be limited. |

Each provider is a separate capability surface; no commitment that username-only recaps are possible. Imports, if introduced, require file schema validation, size limits, local processing where feasible, and explicit consent. Do not fabricate missing historical growth.

## 10. Non-functional requirements

| ID | Target / verification |
|---|---|
| NFR-01 | Mobile-first at 360px and up; no horizontal overflow at 320px except intentional accessible chart scroll. |
| NFR-02 | WCAG 2.2 AA target; normal text contrast ≥4.5:1, large text ≥3:1, UI focus/essential graphics ≥3:1 where applicable; keyboard and screen reader coverage. |
| NFR-03 | Target p75 LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 on representative landing traffic. |
| NFR-04 | Target cache-hit API p95 ≤500ms and cold-core p95 ≤5s in deployment region under defined normal load; upstream outage excluded and surfaced. Hard request deadline ~12s, tuned by host. |
| NFR-05 | Do not block story on optional enrichment; code-split heavy charts and avoid preloading all scenes. |
| NFR-06 | Deterministic analytics and typed serializable payload; unit-test date/metric logic. |
| NFR-07 | Structured logs for provider duration, cache result, upstream cost, error code and correlation ID; no tokens, unnecessary personal data or raw payloads. |
| NFR-08 | Test Chrome, Edge, Firefox and Safari desktop/mobile; static summary and download fallback when Web Share API unsupported. |
| NFR-09 | Fail safely when API schema changes, store unavailable or credentials invalid; no silent synthetic success. |
| NFR-10 | Provider isolation, restricted imports, shadcn policy and token policy enforced by CI. |

## 11. Test strategy and acceptance criteria

Unit tests: username/URL parser; unsupported/future years; year boundary and leap year; duplicate/missing days; streak ties, month ties, all-zero and partial data; pre-account date; current-year cutoff; optional repo coverage; deterministic scene assembly; provider registry.

Integration tests: mocked GraphQL success/null/errors/timeout/429; optional query failure; concurrent cache misses; TTL/stale behavior; redaction; rate limit; export content type and dimensions; public API data contract. Opt-in real GitHub smoke test with public test fixtures and no secrets in logs. Do not depend on live API in regular CI.

E2E: home → GitHub form → story → summary → link → download; direct links/reload; invalid/missing/private profile; no activity; failed API/retry; disabled provider; mobile keyboard/touch; reduced motion; keyboard focus; theme (if enabled); responsive snapshots; no raw markup violation. Test no link or export reveals hidden repository names. Validate visual PNG and long usernames/non-ASCII display names.

Release gates: all P0 FRs pass; no high-severity security findings; accessibility checks and manual keyboard review pass; builds/lint/typecheck/unit/integration/E2E green; rate/caching behavior measured; data-source disclosure and privacy pages available; deployment credential scopes reviewed; sample data clearly labeled; provider additions proven by a fake test adapter without changes to core story player.

## 12. Implementation roadmap

1. Foundation: scaffold Next.js, configure shadcn, design tokens, tactile variants, primitives, lint boundaries, provider contracts and mock fixtures.
2. GitHub provider: credential setup, GraphQL schema validation, annual range, normalization, pure analytics, cache/rate control and error contracts.
3. Story experience: reusable renderer, scene types, player controls, animations, responsive pages and fallback states.
4. Sharing: static summary, canonical link, clipboard/native share, PNG template, privacy disclosures.
5. Hardening: tests, accessibility, performance, observability, deploy staging and production.
6. Expansion: validate next platform independently; implement provider only after access is confirmed. Add immutable snapshots/auth/video only with explicit requirements.

## 13. Implementation constraints and decisions

- Working product name, current-year default, UTC, public-first access, caching strategy, and static PNG MVP are proposed decisions, not finalized user requirements.
- The supplied reference is inspiration, not an instruction to copy assets, branding, or its architecture. Reference uses video generation; MVP uses interactive web scenes. No actual code or live API query has been implemented/tested as part of this SRS.
- Strict shadcn means no raw HTML at feature/page layer, not an impossible DOM-free React app. Approved semantic primitives, root document markup and noninteractive export renderer are explicit exceptions.
- Future provider API capabilities, plan costs, approval and year-long data access are unresolved. Do not enable them until verified.
- Use versioned metric formulas; avoid false stats and undisclosed sampling. Never invent unavailable provider data.

## 14. References
- GitHub Unwrapped: https://githubunwrapped.com/ ; https://github.com/remotion-dev/github-unwrapped
- GitHub GraphQL user/contribution schema: https://docs.github.com/en/graphql/reference/users
- GitHub profile contributions: https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile
- GitHub GraphQL rate limits: https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api
- GitHub REST events history limitations: https://docs.github.com/en/rest/activity/events
- Official shadcn installation: https://ui.shadcn.com/docs/installation
- Motion accessibility: https://motion.dev/docs/react-accessibility
- LinkedIn permissions: https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access
- Meta insights: https://developers.facebook.com/docs/insights/references/
- Color palette: https://colorhunt.co/palette/eaebd0da6c6ccd5656af3e3e
