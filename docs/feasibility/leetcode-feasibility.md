# Phase 06A — Provider Feasibility Assessment: LeetCode

**Date:** 2026-12-02  
**Branch:** `phase/06a-provider-feasibility`  
**Selected Provider (`P06A-01`):** LeetCode (`leetcode`)  
**Outcome (`V06A-01`):** **NO-GO for automated server-side API/scraping** · **Conditional alternative:** User-initiated local archive/JSON import only if explicitly authorized.

---

## 1. Official Access, Terms & Technical Findings (`P06A-02`)

1. **No Official Public Developer API:** LeetCode does not offer an officially documented, supported public REST or GraphQL API, OAuth app registration, or developer tier for third-party profile recaps.
2. **Terms of Service Restrictions:** LeetCode's Terms of Service (`https://leetcode.com/terms/`) prohibit automated crawling, scraping, spidering, and automated scripts placing undue load on platform infrastructure.
3. **Internal Frontend GraphQL Endpoint (`https://leetcode.com/graphql`):**
   - LeetCode's web client internally queries `matchedUser(username).userCalendar(year)` (`activeYears`, `streak`, `totalActiveDays`, `submissionCalendar` as UTC Unix timestamp JSON) and `submitStats`.
   - Because this is an undocumented internal endpoint protected by Cloudflare/anti-bot controls, automated server-side querying risks IP blocks, CAPTCHA challenges, and schema breakage without notice.

---

## 2. Acquisition Modes Evaluated (`P06A-03`)

| Mode | Feasibility & Compliance | Decision |
|---|---|---|
| Server-side `leetcode.com/graphql` polling | Uses undocumented internal endpoint; conflicts with ToS anti-automation rules and Cloudflare protections | **Rejected (No-Go)** |
| Authorized OAuth API | Not offered by LeetCode for third-party developer apps | **Unavailable** |
| User-supplied local JSON / data export import | Compliant if user exports their own data and parses it locally or ephemerally with explicit consent | **Deferred (requires separate owner spec)** |

---

## 3. Core Contract & Architecture Impact (`P06A-04`, `P06A-06`)

- `PlatformId` (`"leetcode"`), `WrappedProvider`, `Recap`, `Heatmap`, and `StoryPlayer` already support non-GitHub providers cleanly without modifying `src/features/github/`.
- No speculative LeetCode provider code was added in Phase 06A.

---

## 4. Recommendation & Next Gate (`V06A-01`, `V06A-02`)

- **Recommendation:** **NO-GO** for live server-side LeetCode username lookup. Keep `/leetcode` in its honest `Coming Soon` state.
- **Next Step:** Owner reviews this feasibility report on `phase/06a-provider-feasibility`. Either close Phase 06A as a clean **No-Go** (keeping MVP focused on GitHub) or authorize a separate **client-side/user-archive import** spec or another platform feasibility study (`LinkedIn`, `X`, or `Instagram`).

