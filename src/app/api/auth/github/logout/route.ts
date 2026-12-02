import { NextResponse } from "next/server";
import { GITHUB_OAUTH_SESSION_COOKIE } from "@/features/github/server/github-oauth";

export async function POST() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(GITHUB_OAUTH_SESSION_COOKIE);
  return response;
}

