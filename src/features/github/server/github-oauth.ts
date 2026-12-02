import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";

export const GITHUB_OAUTH_STATE_COOKIE = "yearbits_gh_oauth_state";
export const GITHUB_OAUTH_SESSION_COOKIE = "yearbits_gh_session";

export interface GitHubOAuthSession {
  username: string;
  accessToken: string;
  issuedAt: number;
}

export interface GitHubOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  sessionSecret: string;
}

export function getGitHubOAuthConfig(): GitHubOAuthConfig | null {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return null;
  }

  const appUrl =
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "http://localhost:3000";

  const redirectUri =
    process.env.GITHUB_OAUTH_REDIRECT_URI?.trim() ||
    `${appUrl.replace(/\/$/, "")}/api/auth/github/callback`;

  const sessionSecret =
    process.env.APP_SESSION_SECRET?.trim() || clientSecret;

  return {
    clientId,
    clientSecret,
    redirectUri,
    sessionSecret,
  };
}

function deriveKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

export function sealGitHubSession(
  session: GitHubOAuthSession,
  secret: string,
): string {
  const key = deriveKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify(session);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function unsealGitHubSession(
  token: string,
  secret: string,
): GitHubOAuthSession | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const key = deriveKey(secret);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");
    const parsed = JSON.parse(decrypted) as Partial<GitHubOAuthSession>;
    if (
      typeof parsed.username === "string" &&
      typeof parsed.accessToken === "string" &&
      typeof parsed.issuedAt === "number"
    ) {
      return {
        username: parsed.username,
        accessToken: parsed.accessToken,
        issuedAt: parsed.issuedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function buildGitHubAuthorizeUrl(
  config: GitHubOAuthConfig,
  state: string,
): string {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", "read:user");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function getAuthenticatedGitHubSession(): Promise<GitHubOAuthSession | null> {
  const config = getGitHubOAuthConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  const raw = cookieStore.get(GITHUB_OAUTH_SESSION_COOKIE)?.value;
  if (!raw) return null;
  return unsealGitHubSession(raw, config.sessionSecret);
}

