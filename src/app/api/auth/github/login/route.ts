import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  GITHUB_OAUTH_STATE_COOKIE,
  buildGitHubAuthorizeUrl,
  getGitHubOAuthConfig,
} from "@/features/github/server/github-oauth";

export async function GET() {
  const config = getGitHubOAuthConfig();
  if (!config) {
    return NextResponse.json(
      {
        error: "OAUTH_NOT_CONFIGURED",
        message:
          "GitHub OAuth is not configured on this server. Public GitHub recaps remain available.",
      },
      { status: 503 },
    );
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const authorizeUrl = buildGitHubAuthorizeUrl(config, state);
  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(GITHUB_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return response;
}

