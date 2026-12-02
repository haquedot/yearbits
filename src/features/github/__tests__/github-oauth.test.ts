import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  buildGitHubAuthorizeUrl,
  sealGitHubSession,
  unsealGitHubSession,
} from "../server/github-oauth";

describe("github-oauth", () => {
  const secret = "test-session-secret-for-unit-tests";

  it("seals and unseals a GitHubOAuthSession round-trip", () => {
    const sealed = sealGitHubSession(
      {
        username: "haquedot",
        accessToken: "gho_example_token_123",
        issuedAt: 1700000000000,
      },
      secret,
    );

    const unsealed = unsealGitHubSession(sealed, secret);
    expect(unsealed).toEqual({
      username: "haquedot",
      accessToken: "gho_example_token_123",
      issuedAt: 1700000000000,
    });
  });

  it("returns null when unsealing with wrong secret or tampered token", () => {
    const sealed = sealGitHubSession(
      {
        username: "haquedot",
        accessToken: "gho_example_token_123",
        issuedAt: 1700000000000,
      },
      secret,
    );

    expect(unsealGitHubSession(sealed, "wrong-secret")).toBeNull();
    expect(unsealGitHubSession("invalid-token", secret)).toBeNull();
  });

  it("builds GitHub authorize URL with read:user scope and state", () => {
    const url = buildGitHubAuthorizeUrl(
      {
        clientId: "cid_123",
        clientSecret: "csec_456",
        redirectUri: "https://yearbits.dev/api/auth/github/callback",
        sessionSecret: secret,
      },
      "csrf_state_xyz",
    );

    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://github.com");
    expect(parsed.pathname).toBe("/login/oauth/authorize");
    expect(parsed.searchParams.get("client_id")).toBe("cid_123");
    expect(parsed.searchParams.get("scope")).toBe("read:user");
    expect(parsed.searchParams.get("state")).toBe("csrf_state_xyz");
  });
});

