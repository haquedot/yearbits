# Owner-Authenticated Private GitHub Recap — Security & Consent Spec

## 1. Purpose
Allow a GitHub user to optionally authenticate via GitHub OAuth 2.0 to include their private repository contributions in their own Yearbits recap, while keeping the public unauthenticated GitHub recap flow unchanged.

## 2. OAuth Scopes & Consent
- **Scopes requested:** `read:user` (minimum scope to identify the authenticated owner and read their private contribution calendar when consented).
- **Explicit consent:** Users must click **"Connect Private GitHub"**; no automatic sign-in or background token collection.

## 3. Token & Session Security
- **Server-only tokens:** The OAuth `access_token` is never exposed to client JavaScript, URLs, or logs.
- **CSRF protection:** `/api/auth/github/login` generates a cryptographically random `state` token stored in an `HttpOnly`, `SameSite=Lax` cookie and verified on `/api/auth/github/callback`.
- **Session cookie:** Stored as an `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookie signed/encrypted with `APP_SESSION_SECRET` (or `GITHUB_OAUTH_CLIENT_SECRET` fallback in dev).
- **Revocation:** `/api/auth/github/logout` clears the session cookie immediately.

## 4. Cache Isolation
- Public recaps use `public:github:<username>:<year>`.
- Private owner recaps must never be written to the public cache; they are keyed by `private:github:<username>:<year>` or bypassed per-request.

