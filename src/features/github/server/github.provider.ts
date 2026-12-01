import "server-only"

import {
  fetchGitHubAnnualData,
  type GitHubClientOptions,
} from "@/features/github/api/github-client.server"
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
      return fetchGitHubAnnualData(request, clientOptions)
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

