# GitHub Recap Methodology & API Limitations

## 1. Public-Visible Scope

- Yearbits queries only **publicly visible** GitHub profile metadata and contribution activity via GitHub's GraphQL API (`https://api.github.com/graphql`) using a server-only least-privilege credential with no private-repository scopes.
- No scraping or limited REST Events feed substitution is used for annual summaries.

## 2. UTC Calendar Boundaries & Eligibility

- Calendar years run strictly from `YYYY-01-01T00:00:00.000Z` through `YYYY-12-31T23:59:59.999Z` (`UTC`).
- For the current UTC calendar year, recaps are labeled `Year to date • through YYYY-MM-DD (UTC)`. Future days are marked `future` and never counted as inactive days or included in denominators.
- For accounts created during the selected year, active-day consistency and streak eligibility begin on the later of January 1 or the account's UTC creation date. Pre-account years display an explicit notice instead of fabricated zero stats.

## 3. Authoritative Counts & Missing Data Policy

- **Annual contributions:** Uses `contributionCalendar.totalContributions` as the authoritative calendar count. Category counts (`totalCommitContributions`, `totalPullRequestContributions`, `totalIssueContributions`, `totalPullRequestReviewContributions`, `totalRepositoryContributions`) are labeled accurately and never summed to reconstruct the calendar total.
- **Discrepancies:** If `contributionCalendar.totalContributions` differs from the sum of observed daily calendar counts (which can occur under GitHub visibility rules), a warning is surfaced without altering or double-counting totals.
- **Unknown vs. explicit zero:** Observed `0` days are inactive days. Missing expected calendar days are preserved as `unknown` (`null`), break consecutive streak runs, and suppress exact consistency percentages (`consistency: null`).
- **Deterministic ties:** Earliest month, earliest UTC date, and earliest weekday (`Sunday` → `Saturday`) break ties deterministically.

## 4. Current API Limitations

- Public GitHub contributions do not represent all local Git commits, private work, lines of code written, hours coded, or annual follower/star growth.
- Live public links re-fetch/revalidate cached periods (`3600s` current year, `86400s` historical, `300s` negative cache) and are not permanent immutable snapshots.
- Optional repository and primary-language spotlights (`P02-O1`–`P02-O3`) are deferred P1 items pending explicit owner approval.

