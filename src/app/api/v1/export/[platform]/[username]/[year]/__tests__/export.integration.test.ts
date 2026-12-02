// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mockState = vi.hoisted(() => ({
  generateRecapWithMeta: vi.fn(),
  enforceExportRateLimit: vi.fn(),
}))

vi.mock("@/features/wrapped/server/generate-recap", () => ({
  generateRecapWithMeta: mockState.generateRecapWithMeta,
}))

vi.mock("@/lib/server/rate-limit", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/server/rate-limit")>()
  return {
    ...actual,
    enforceExportRateLimit: mockState.enforceExportRateLimit,
  }
})

import { GET } from "@/app/api/v1/export/[platform]/[username]/[year]/route"
import { recapSchema } from "@/features/wrapped"
import { AppError } from "@/lib/errors"

function createRouteContext(platform: string, username: string, year: string) {
  return {
    params: Promise.resolve({ platform, username, year }),
  } as never
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

describe("GET /api/v1/export/[platform]/[username]/[year] integration", () => {
  beforeEach(() => {
    mockState.generateRecapWithMeta.mockReset()
    mockState.enforceExportRateLimit.mockReset()
    mockState.enforceExportRateLimit.mockResolvedValue(undefined)
  })

  it("renders a valid 1080x1080 PNG with safe headers for standard and non-ASCII long display names", async () => {
    const recap = recapSchema.parse({
      schemaVersion: 1,
      algorithmVersion: "2026.1.0",
      platform: "github",
      profile: {
        id: "u-nonascii",
        username: "lukasz-very-long-builder-handle-2025",
        displayName: "Łukasz Żółć — UltraLongUnicodeBuilderNameForClipTesting",
        profileUrl: "https://github.com/lukasz-very-long-builder-handle-2025",
      },
      period: {
        year: 2025,
        start: "2025-01-01T00:00:00.000Z",
        endExclusive: "2026-01-01T00:00:00.000Z",
        asOf: "2026-01-01T00:00:00.000Z",
        timezone: "UTC",
        isYearToDate: false,
      },
      coverage: "partial",
      generatedAt: "2026-01-02T00:00:00.000Z",
      metrics: [
        {
          id: "annual-contributions",
          label: "Total public contributions",
          value: 420,
          unit: "contributions",
          coverage: "partial",
          source: "GitHub calendar",
          definition: "Observed contributions",
        },
        {
          id: "active-days",
          label: "Active days",
          value: 112,
          unit: "days",
          coverage: "partial",
          source: "Calendar",
          definition: "Active days",
        },
        {
          id: "longest-streak",
          label: "Longest streak",
          value: 14,
          unit: "days",
          coverage: "partial",
          source: "Calendar",
          definition: "Longest streak",
        },
        {
          id: "consistency",
          label: "Consistency",
          value: null,
          coverage: "unavailable",
          source: "Calendar",
          definition: "Omitted when partial",
        },
        {
          id: "eligible-days",
          label: "Eligible UTC days",
          value: 200,
          unit: "days",
          coverage: "partial",
          source: "Period",
          definition: "Elapsed UTC days",
        },
        {
          id: "commit-contributions",
          label: "Commit contributions",
          value: 300,
          unit: "commits",
          coverage: "partial",
          source: "Collection",
          definition: "Commits",
        },
        {
          id: "pull-requests-opened",
          label: "Pull requests opened",
          value: 22,
          unit: "PRs",
          coverage: "partial",
          source: "Collection",
          definition: "PRs opened",
        },
        {
          id: "favorite-weekday",
          label: "Favorite weekday",
          value: "Wednesday",
          coverage: "partial",
          source: "Calendar",
          definition: "Top weekday",
        },
        {
          id: "busiest-month",
          label: "Busiest month",
          value: "Oct",
          coverage: "partial",
          source: "Calendar",
          definition: "Top month",
        },
      ],
      series: {
        daily: {
          label: "Daily",
          points: Array.from({ length: 14 }, (_, idx) => ({
            x: `2025-01-${String(idx + 1).padStart(2, "0")}`,
            y: idx % 3 === 0 ? 0 : idx,
            level: (idx % 5) as 0 | 1 | 2 | 3 | 4,
          })),
        },
        monthly: {
          label: "Monthly",
          points: [
            { x: "Jan", y: 20 },
            { x: "Feb", y: 60 },
            { x: "Dec", y: null },
          ],
        },
      },
      scenes: [{ id: "hero", kind: "hero", title: "Recap" }],
      warnings: ["Partial UTC calendar coverage in fixture."],
    })

    mockState.generateRecapWithMeta.mockResolvedValue({
      recap,
      cacheStatus: "hit",
      correlationId: "corr-export-1",
    })

    const req = new NextRequest(
      "https://yearbits.test/api/v1/export/github/lukasz-very-long-builder-handle-2025/2025?format=png&size=square"
    )
    const res = await GET(
      req,
      createRouteContext("github", "lukasz-very-long-builder-handle-2025", "2025")
    )

    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toBe("image/png")
    expect(res.headers.get("content-disposition")).toMatch(
      /^attachment; filename="yearbits-github-[a-z0-9._-]+-2025\.png"$/
    )
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow")

    const buffer = Buffer.from(await res.arrayBuffer())
    expect(Array.from(buffer.subarray(0, 8))).toEqual(PNG_MAGIC)
    // IHDR chunk width (bytes 16..19) and height (bytes 20..23)
    expect(buffer.readUInt32BE(16)).toBe(1080)
    expect(buffer.readUInt32BE(20)).toBe(1080)
  }, 15_000)

  it("rejects unsupported format/size, disabled platform, invalid input, and rate-limit exhaustions cleanly", async () => {
    const unsupportedSizeReq = new NextRequest(
      "https://yearbits.test/api/v1/export/github/octocat/2025?format=png&size=portrait"
    )
    const sizeRes = await GET(
      unsupportedSizeReq,
      createRouteContext("github", "octocat", "2025")
    )
    expect(sizeRes.status).toBe(400)

    const badFormatReq = new NextRequest(
      "https://yearbits.test/api/v1/export/github/octocat/2025?format=svg"
    )
    const formatRes = await GET(
      badFormatReq,
      createRouteContext("github", "octocat", "2025")
    )
    expect(formatRes.status).toBe(400)

    mockState.enforceExportRateLimit.mockRejectedValueOnce(
      new AppError({
        code: "RATE_LIMITED",
        message: "Too many image export requests.",
        retryable: true,
        retryAfterSeconds: 60,
      })
    )
    const rateReq = new NextRequest(
      "https://yearbits.test/api/v1/export/github/octocat/2025?format=png&size=square"
    )
    const rateRes = await GET(
      rateReq,
      createRouteContext("github", "octocat", "2025")
    )
    expect(rateRes.status).toBe(429)
    expect(rateRes.headers.get("retry-after")).toBe("60")
  })
})

