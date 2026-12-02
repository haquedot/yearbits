import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  GITHUB_OAUTH_SESSION_COOKIE,
  GITHUB_OAUTH_STATE_COOKIE,
  getGitHubOAuthConfig,
  sealGitHubSession,
} from "@/features/github/server/github-oauth";

export async function GET(request: Request) {
  const config = getGitHubOAuthConfig();
  if (!config) {
    return NextResponse.json(
      { error: "OAUTH_NOT_CONFIGURED" },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GITHUB_OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.json(
      { error: "INVALID_OAUTH_STATE", message: "OAuth state mismatch." },
      { status: 400 },
    );
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.json(
      { error: "OAUTH_TOKEN_EXCHANGE_FAILED" },
      { status: 502 },
    );
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return NextResponse.json(
      { error: "OAUTH_TOKEN_MISSING" },
      { status: 502 },
    );
  }

  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "Yearbits",
    },
  });

  if (!userRes.ok) {
    return NextResponse.json(
      { error: "OAUTH_USER_FETCH_FAILED" },
      { status: 502 },
    );
  }

  const userData = (await userRes.json()) as { login?: string };
  if (!userData.login) {
    return NextResponse.json(
      { error: "OAUTH_USER_MISSING" },
      { status: 502 },
    );
  }

  const sealed = sealGitHubSession(
    {
      username: userData.login.toLowerCase(),
      accessToken: tokenData.access_token,
      issuedAt: Date.now(),
    },
    config.sessionSecret,
  );

  const response = NextResponse.redirect(
    new URL(`/github/${userData.login.toLowerCase()}`, url.origin),
  );
  response.cookies.delete(GITHUB_OAUTH_STATE_COOKIE);
  response.cookies.set(GITHUB_OAUTH_SESSION_COOKIE, sealed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return response;
}

