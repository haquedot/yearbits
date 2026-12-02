# LinkedIn Provider Feasibility Review (Phase 06C)

**Date:** 2026-12-02  
**Branch:** `phase/06c-provider-feasibility`  
**Decision:** **NO-GO for automated public lookup / scraping**; **CONDITIONAL GO for client-side LinkedIn Data Export (ZIP/CSV) import** (if separately authorized).

---

## 1. Official API & Terms of Service Assessment
- **Public unauthenticated lookup:** LinkedIn does **not** provide a public, unauthenticated API for reading a user's posts, reactions, connections, or annual activity history.
- **Official LinkedIn REST / Marketing APIs:** Require approved LinkedIn Developer Partner / Marketing Developer Platform review, OAuth 2.0 (`r_liteprofile` / `w_member_social` / organization scopes), and do **not** expose a general-purpose annual personal activity/post-history endpoint for arbitrary public profiles.
- **Scraping / unofficial endpoints:** Explicitly prohibited by LinkedIn's User Agreement (§8.2) and anti-bot protections. Yearbits will **never** scrape LinkedIn or use unofficial session cookies.

## 2. Compliant Alternative: User-Supplied LinkedIn Data Export
- LinkedIn provides every member with a self-service **"Get a copy of your data"** archive (CSV files such as `Shares.csv`, `Comments.csv`, `Reactions.csv`, `Connections.csv`).
- A 100% client-side CSV/ZIP parser (mirroring Phase 06B's local LeetCode JSON import) would require **zero** server credentials, **zero** scraping, and **zero** ToS risk.

## 3. Recommendation
1. Keep `/linkedin` as **Coming Soon** (`enabled: false`) in `src/features/wrapped/registry/platforms.ts`.
2. Do **not** implement automated LinkedIn lookup.
3. If desired, authorize **Phase 06D (`phase/06d-linkedin-import`)** for a 100% client-side LinkedIn Data Export CSV import.

