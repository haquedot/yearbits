# GitHub Recap Methodology & API Limitations

## 1. Scope & Authorization

- Yearbits queries **publicly visible** GitHub profile metadata, contribution calendars, repository contribution connections, pull request/issue search timelines, and bounded default-branch commit history via GitHub's GraphQL API (`https://api.github.com/graphql`) using a server-only credential.
- When an authenticated owner connects via optional GitHub OAuth (`read:user`), aggregate private contribution counts (`restrictedContributionsCount`) are included strictly for that signed-in owner without exposing private repository names, commit messages, or private commit timestamps.
- No web scraping or limited REST Events feed substitution is used for annual recaps.

## 2. UTC Calendar Boundaries, Eligibility & Display Time Zones

- Annual reporting periods follow strict UTC calendar boundaries from `YYYY-01-01T00:00:00.000Z` through `YYYY-12-31T23:59:59.999Z` (`UTC`).
- For the current UTC calendar year, recaps are labeled `Year to date • through YYYY-MM-DD (UTC)`. Future dates are marked `future` and excluded from inactive day counts and denominators.
- For accounts created during the selected year, consistency and streak eligibility begin on the later of January 1 or the account's UTC creation date. Pre-account years display an explicit unavailable notice.
- **Coding Clock Time Zones (`src/lib/timezone.ts`):** Underlying annual contribution totals remain anchored to UTC calendar boundaries. Accessible public commit timestamps can be rendered in `UTC` (default), browser local time, or any valid IANA time zone (e.g., `Asia/Kolkata`, `America/New_York`, `Europe/London`) using DST-aware `Intl.DateTimeFormat` conversion without altering underlying UTC counts.

## 3. Authoritative Counts & Category Distinctions

- **Annual contributions:** Uses `contributionCalendar.totalContributions` as the authoritative total. Component totals (`totalCommitContributions`, `totalPullRequestContributions`, `totalIssueContributions`, `totalPullRequestReviewContributions`, `totalRepositoryContributions`) are reported separately and never summed to reconstruct the calendar total.
- **Commit contributions vs. retrieved commits:** GitHub-recognized commit contributions (`totalCommitContributions`) and independently scanned accessible default-branch commits (`commitHistory.records.length`) are kept strictly distinct and never treated as interchangeable.
- **Private split:** Under unauthenticated public view, private contributions remain unavailable (`null`). Under owner-authorized `read:user` sessions, `privateContributions = restrictedContributionsCount` and `publicContributions = max(0, total - restrictedContributionsCount)`.
- **Unknown vs. explicit zero:** Observed `0` days are inactive days. Missing expected calendar days are marked `unknown` (`null`), break streaks, and suppress exact consistency percentages (`consistency: null`).
- **Deterministic ties:** Earliest month, earliest UTC date, earliest weekday (`Sunday` → `Saturday`), earliest hour (`00:00` → `23:00`), and alphabetical `nameWithOwner` break ties deterministically.

## 4. Pull Request & Issue Cohort Definitions

- **Pull request cohort merge rate:**
  - `cohortMergeRatePercent = (openedInYearMergedByCutoff / openedInYear) × 100` (computed only when `openedInYear > 0`; otherwise `null`).
  - Pull requests opened in the prior year (`Dec YYYY-1`) and merged in the selected year (`Jan YYYY`) count toward `mergedInYear`, **not** `openedInYear` or `cohortMergeRatePercent`.
  - Merges are never inferred merely from `state === "CLOSED"`. Historical cutoffs use timeline `ClosedEvent` / `ReopenedEvent` and `mergedAt` timestamps rather than today's live state.
- **Issue distinctions:**
  - `openedInYear`: issues authored by the user created within the period.
  - `authoredClosedInYear`: authored issues reconstructed as closed within the period (`COMPLETED` vs. `NOT_PLANNED`).
  - `personallyClosedInYear`: issues closed by a verified `ClosedEvent.actor` matching the requested user login (distinct from issues authored by the user and closed by others).

## 5. Repository Leaderboard & Commit Time Limitations

- **Repository ranking formula:** Ranked by `commitContributions + pullRequestCount + issueCount + reviewCount` across GraphQL `*ContributionsByRepository(maxRepositories: 100)` connections for commits, authored PRs, authored issues, and PR reviews (alphabetical `nameWithOwner` tie-breaker). Both owned and external/organization public repositories are included; repository lifetime stars/forks are never used as annual contributions.
- **Commit timestamps:** Extracted from `authoredDate` (never mixing `committedDate`), deduplicated by commit SHA (`oid`) across up to `25` public contributed repositories (`1,500` commit cap, `3` pages/repo), and verified against the requested author login. Commit timestamps reflect Git author metadata, not coding session duration, and partial/capped scans are labeled `"Based on accessible commit history."`.
- **Developer personality (`personality.analytics.ts`):** Assigned using transparent deterministic thresholds on coding time-of-day categories (`Early Morning 05:00–08:59`, `Morning 09:00–11:59`, `Afternoon 12:00–16:59`, `Evening 17:00–20:59`, `Night 21:00–23:59`, `Late Night 00:00–04:59`), weekend share (`>= 40%`), collaboration reviews/external repos, and consistency, with `"The Builder"` neutral fallback below the 10-commit clock sample threshold.

## 6. Current API & Cache Constraints

- GitHub Search pagination caps results at `1,000` items (Yearbits inspects bounded pages per query and marks truncation as `coverage: "partial"`).
- Default-branch commit history excludes commits only present on unmerged feature branches, deleted/inaccessible repositories, and private repositories under `read:user`.
- Public recaps cache normalized outputs (`wrapped:v1:2026.2.0:...`) for `3600s` (current YTD), `86400s` (historical), and `300s` (negative 404); owner-authenticated recaps bypass public caches (`useCache: false`, `private, no-store`).
