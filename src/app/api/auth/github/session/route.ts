import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  GITHUB_OAUTH_SESSION_COOKIE,
  getGitHubOAuthConfig,
  unsealGitHubSession,
} from "@/features/github/server/github-oauth";

export async function GET() {
  const config = getGitHubOAuthConfig();
  if (!config) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
    });
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(GITHUB_OAUTH_SESSION_COOKIE)?.value;
  if (!raw) {
    return NextResponse.json({
      configured: true,
      authenticated: false,
    });
  }

  const session = unsealGitHubSession(raw, config.sessionSecret);
  if (!session) {
    return NextResponse.json({
      configured: true,
      authenticated: false,
    });
  }

  return NextResponse.json({
    configured: true,
    authenticated: true,
    username: session.username,
  });
}

