# Yearbits — Operations, Security & Release Runbook

This runbook documents production environment configuration, security controls, live smoke checks, cache/quota handling, and rollback procedures for **Yearbits** (Public GitHub MVP).

---

## 1. Environment Variables

| Variable | Required | Purpose | Notes |
|---|---|---|---|
| `GITHUB_TOKEN` | Yes (server) | Public GitHub GraphQL API access | Fine-grained PAT with **no private repo/org scopes**; never prefixed with `NEXT_PUBLIC_` |
| `APP_URL` | Yes | Canonical public origin for share links, `sitemap.xml`, `robots.txt`, and OG metadata | Example: `https://yearbits.com` |
| `REDIS_URL` | Recommended (prod) | Shared cache + distributed fixed-window rate limiting across serverless/container instances | Falls back safely to bounded in-memory LRU when unset |
| `GITHUB_GRAPHQL_URL` | Optional | Override GitHub GraphQL endpoint | Defaults to `https://api.github.com/graphql` |
| `YEARBITS_VIDEO_EXPORT` | Optional (`0` default) | Enables `POST /api/v1/export/video` HyperFrames MP4 rendering on Node.js runtimes | Set to `1` only where `ffmpeg`, `ffprobe`, and headless Chromium are available |
| `YEARBITS_VIDEO_WORKERS` | Optional | Capture workers for one render | Leave unset to choose up to four based on available CPU and free memory. Set to `1` on a memory-constrained host |
| `PRODUCER_HEADLESS_SHELL_PATH` | Optional | Path to verified Chromium / `chrome-headless-shell` executable for `@hyperframes/producer` | Or run `npx hyperframes browser ensure` during image build |

### Local video renders

The renderer processes one job at a time. The dialog defaults to **Quick scenes**, which captures one still per story scene and uses FFmpeg's `setts` bitstream filter to hold each image for that scene's duration. It keeps the chosen resolution and audio mix. **Full animation** captures every 30 FPS frame and uses hardware H.264 encoding when available. Longer animated videos can capture frames in parallel. On Windows, HyperFrames probes for hardware rendering and falls back to software when needed. You can set `PRODUCER_BROWSER_GPU_MODE=software` to use software capture explicitly when troubleshooting. Videos longer than 30 seconds have a 30-minute render deadline. Shorter exports have a 10-minute deadline. Completed files expire after 15 minutes.

When verifying changes to the queue in development, restart `npm run dev` before starting the next export. Render jobs and their settings live in the current Node process. A shorter duration or 720p resolution reduces local render time.

---

## 2. Security & Privacy Controls

- **Headers (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy` (`frame-ancestors 'none'`, `object-src 'none'`, `img-src 'self' data: blob: https://avatars.githubusercontent.com`).
- **API & Export Hardening:**
  - `GET /api/v1/wrapped/[platform]/[username]/[year]` and `GET /api/v1/export/[platform]/[username]/[year]` validate platform, username, year bounds, and `format=png&size=square`.
  - Avatar fetches in `loadTrustedAvatarDataUri` enforce HTTPS and `TRUSTED_AVATAR_HOSTS` (`avatars.githubusercontent.com`) with a 1.5s timeout and 1.5 MB byte cap.
  - Individual recap URLs and API responses return `X-Robots-Tag: noindex, nofollow`.
- **Logging:** Structured JSON logs record `correlationId`, `platform`, `year`, `durationMs`, `cacheStatus`, and `httpStatus` while redacting client IPs, tokens, and private metadata.

---

## 3. Cache, Rate Limits & Dependency Outage Behavior

- **Cache Windows:** Active UTC year defaults to 1 hour; historical completed UTC years default to 24 hours; missing-user negative lookups default to 5 minutes.
- **Rate Limits:** Fixed 60-second per-client window on recap generation and stricter 5/minute budget on PNG export, returning `429` with `Retry-After`.
- **Degraded Mode:** On transient upstream GitHub errors, stale cached recaps (when available) are served with `X-Cache: stale` and `Cache-Control: private, no-store`.

---

## 4. Credential Rotation & Cache Removal

1. **GitHub Token Rotation:** Create a new least-privilege token, update `GITHUB_TOKEN` in hosting secrets, redeploy/restart workers, and revoke the old token.
2. **Cache Purge:** Flush `yearbits:recap:*` keys in Redis (or redeploy if running in-memory fallback).

---

## 5. Pre-Release & Rollback Checklist

1. Run `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:integration`, `npm run build`, and `npm run test:e2e`.
2. Run `npm audit --audit-level=high`.
3. Run live smoke test with configured token: `node --env-file=.env.local scripts/smoke-github.mjs`.
4. **Rollback:** Revert the hosting deployment to the previous verified `main` release SHA; no database migrations exist in the MVP.

---

## 6. Known MVP Scope & Deferrals

- Public GitHub profiles only (`2008`–current UTC year); LeetCode/LinkedIn/X/Instagram routes display `Coming Soon`.
- Deferred P1 items: `P02-O1`/`O2`/`O3` repository/language/coding-identity enrichment (`D-005`) and `P04-O1` 1080×1920 portrait PNG export (`D-007`).

