import type {
  Recap,
  RecapRequest,
  WrappedProvider,
} from "@/features/wrapped"

interface FakeLeetCodeRaw {
  handle: string
  solvedTotal: number
  easy: number
  medium: number
  hard: number
}

interface FakeLeetCodeNormalized {
  username: string
  solvedTotal: number
  breakdown: { easy: number; medium: number; hard: number }
}

/**
 * Test-only non-GitHub provider adapter proving core contracts and orchestration
 * do not assume commits, repositories, or GitHub-specific types.
 */
export function createFakeLeetCodeProvider(): WrappedProvider<
  FakeLeetCodeRaw,
  FakeLeetCodeNormalized
> {
  return {
    id: "leetcode",
    normalizeUsername(input: string): string {
      return input.trim().toLowerCase()
    },
    async fetch(request: RecapRequest): Promise<FakeLeetCodeRaw> {
      return {
        handle: request.username,
        solvedTotal: 144,
        easy: 60,
        medium: 68,
        hard: 16,
      }
    },
    normalize(raw: FakeLeetCodeRaw): FakeLeetCodeNormalized {
      return {
        username: raw.handle,
        solvedTotal: raw.solvedTotal,
        breakdown: {
          easy: raw.easy,
          medium: raw.medium,
          hard: raw.hard,
        },
      }
    },
    buildRecap(data: FakeLeetCodeNormalized, request: RecapRequest): Recap {
      return {
        schemaVersion: 1,
        algorithmVersion: "test-fake-1.0",
        platform: "leetcode",
        profile: {
          id: `lc:${data.username}`,
          username: data.username,
          displayName: data.username,
          profileUrl: `https://leetcode.com/u/${data.username}/`,
        },
        period: request.period,
        coverage: "complete",
        generatedAt: request.period.asOf,
        metrics: [
          {
            id: "problems-solved",
            label: "Problems solved",
            value: data.solvedTotal,
            unit: "problems",
            coverage: "complete",
            source: "fake-leetcode-fixture",
            definition: "Total solved problems in the test fixture.",
          },
        ],
        series: {},
        scenes: [
          {
            id: "welcome",
            kind: "hero",
            title: `${data.username} in ${request.period.year}`,
          },
          {
            id: "solved",
            kind: "metric",
            title: "Solved problems",
            metricIds: ["problems-solved"],
          },
          {
            id: "difficulty",
            kind: "breakdown",
            title: "Difficulty mix",
            items: [
              { label: "Easy", value: data.breakdown.easy, coverage: "complete" },
              {
                label: "Medium",
                value: data.breakdown.medium,
                coverage: "complete",
              },
              { label: "Hard", value: data.breakdown.hard, coverage: "complete" },
            ],
          },
          {
            id: "finale",
            kind: "summary",
            title: "Year summary",
            metricIds: ["problems-solved"],
          },
        ],
        warnings: [],
      }
    },
  }
}

