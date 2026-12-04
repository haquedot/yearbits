import "server-only"

import {
  fetchGitHubAnnualData,
  type GitHubClientOptions,
} from "@/features/github/api/github-client.server"
import { getAuthenticatedGitHubSession } from "@/features/github/server/github-oauth"
import { parseGitHubUsernameInput } from "@/features/github/domain/github.schema"
import type {
  GitHubRawResult,
  NormalizedGitHubData,
} from "@/features/github/domain/github.types"
import { normalizeGitHubData } from "@/features/github/domain/normalize-github"
import { buildGitHubRecap } from "@/features/github/scenes/build-scenes"
import type { Recap, RecapRequest, WrappedProvider } from "@/features/wrapped"

export function createGitHubProvider(
  clientOptions: GitHubClientOptions = {}
): WrappedProvider<GitHubRawResult, NormalizedGitHubData> {
  return {
    id: "github",
    normalizeUsername(input: string): string {
      return parseGitHubUsernameInput(input).normalizedUsername
    },
    async fetch(request: RecapRequest): Promise<GitHubRawResult> {
      const oauthSession = request.visibility === "owner-aggregate" && !clientOptions.token
        ? await getAuthenticatedGitHubSession().catch(() => null)
        : null
      const ownerToken =
        oauthSession &&
        oauthSession.username.toLowerCase() === request.username.toLowerCase()
          ? oauthSession.accessToken
          : undefined

      return fetchGitHubAnnualData(request, {
        ...clientOptions,
        ...(ownerToken
          ? { token: ownerToken, privateScopeAuthorized: true }
          : {}),
      })
    },
    normalize(
      raw: GitHubRawResult,
      request: RecapRequest
    ): NormalizedGitHubData {
      return normalizeGitHubData(raw, request)
    },
    buildRecap(data: NormalizedGitHubData, request: RecapRequest): Recap {
      return buildGitHubRecap(data, request)
    },
  }
}

export const githubProvider = createGitHubProvider()

