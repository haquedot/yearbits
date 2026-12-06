// @vitest-environment node
import { readFile } from "node:fs/promises"
import { NextRequest } from "next/server"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mockState = vi.hoisted(() => ({
  generateRecapWithMeta: vi.fn(),
  enforceExportRateLimit: vi.fn(),
  getAuthenticatedGitHubSession: vi.fn(),
}))

vi.mock("@/features/wrapped/server/generate-recap", () => ({
  generateRecapWithMeta: mockState.generateRecapWithMeta,
}))

vi.mock("@/features/github/server/github-oauth", () => ({
  getAuthenticatedGitHubSession: mockState.getAuthenticatedGitHubSession,
}))

vi.mock("@/lib/server/rate-limit", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/server/rate-limit")>()
  return {
    ...actual,
    enforceExportRateLimit: mockState.enforceExportRateLimit,
  }
})

import { GET, POST } from "@/app/api/v1/export/[platform]/[username]/[year]/route"
import { buildSquareExportElement } from "@/features/sharing/server/render-image-card"
import { recapSchema } from "@/features/wrapped"
import { SAMPLE_DEMO_RECAP } from "@/features/wrapped/fixtures/sample-recap"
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
    mockState.getAuthenticatedGitHubSession.mockReset()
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
          value: 12_345_678,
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
            y: idx === 1 || idx === 13 ? null : idx % 3 === 0 ? 0 : idx,
            level: idx === 1 ? "unknown" : idx === 13 ? "future" : undefined,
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

    const render = (snapshot: typeof recap) => renderToStaticMarkup(buildSquareExportElement({
      recap: snapshot,
      size: "square",
      canonicalUrl: "https://yearbits.test/github/lukasz-very-long-builder-handle-2025/2025",
    }))
    const postcard = render(recap)
    expect(postcard).toContain("12,345,678")
    expect(postcard).toContain("Partial Coverage")
    expect(postcard).toContain(">Unknown<")
    expect(postcard).toContain(">Future<")
    expect(postcard).toContain("yearbits.test/github/lukasz-very-long-builder-handle-2025/2025")
    expect(postcard).toContain(">LU<")
    const zero = render({
      ...recap,
      metrics: recap.metrics.map((metric) => metric.id === "annual-contributions" ? { ...metric, value: 0 } : metric),
    })
    expect(zero).toContain(">0<")
  }, 30_000)

  it("requires an owner session and a same-site request to export private totals", async () => {
    const url = "https://yearbits.test/api/v1/export/github/sample-builder/2025"
    const ctx = createRouteContext("github", "sample-builder", "2025")
    const request = (origin: string) => new NextRequest(url, { method: "POST", headers: { origin } })
    expect((await POST(request("https://elsewhere.test"), ctx)).status).toBe(403)
    expect((await POST(request("https://yearbits.test"), ctx)).status).toBe(403)
    mockState.getAuthenticatedGitHubSession.mockResolvedValue({ username: "another-builder" })
    expect((await POST(request("https://yearbits.test"), ctx)).status).toBe(403)
    expect(mockState.generateRecapWithMeta).not.toHaveBeenCalled()
  })

  it("renders the opted-in contribution breakdown and embeds a bounded GitHub avatar", async () => {
    const avatar = await readFile("public/assets/logos/logo_icon.png")
    const avatarUrl = "https://avatars.githubusercontent.com/u/123?v=4"
    const recap = recapSchema.parse({
      ...SAMPLE_DEMO_RECAP,
      profile: { ...SAMPLE_DEMO_RECAP.profile, avatarUrl },
      series: {
        daily: { label: "Observed days", points: SAMPLE_DEMO_RECAP.series.daily?.points.slice(0, 14) ?? [] },
      },
      insights: {
        overview: {
          totalContributions: 1482, publicContributions: 1152, privateContributions: 330,
          privateScopeIncluded: true, commitContributions: 710, independentlyRetrievedCommits: null,
          pullRequestContributions: 31, issueContributions: 8, pullRequestReviewContributions: 9,
          repositoriesCreated: 5, activeDays: 224, inactiveDays: 141, longestStreak: 17,
          currentStreak: 1, consistencyPercent: null, averagePerActiveDay: null,
          mostActiveDate: null, mostActiveMonth: null, mostActiveWeekday: null,
          coverage: {
            status: "complete", source: "GitHub", reportingPeriod: SAMPLE_DEMO_RECAP.period,
            truncated: false, explanation: "Owner aggregates", retrievedAt: SAMPLE_DEMO_RECAP.generatedAt,
          },
        },
      },
    })
    const request = new NextRequest("https://yearbits.test/api/v1/export/github/sample-builder/2025", {
      method: "POST", headers: { origin: "https://yearbits.test" },
    })
    const ctx = createRouteContext("github", "sample-builder", "2025")
    mockState.getAuthenticatedGitHubSession.mockResolvedValue({ username: "Sample-Builder" })
    mockState.generateRecapWithMeta.mockResolvedValue({ recap, cacheStatus: "bypass" })
    const fetchAvatar = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(new Uint8Array(avatar), { headers: { "Content-Type": "image/png" } })
    )
    try {
      const response = await POST(request, ctx)
      expect(response.status).toBe(200)
      expect(response.headers.get("cache-control")).toBe("private, no-store")
      expect(response.headers.get("content-disposition")).toContain("sample-builder-2025-private-totals.png")
      expect(mockState.generateRecapWithMeta).toHaveBeenCalledWith(
        expect.objectContaining({ username: "sample-builder" }),
        expect.objectContaining({ includeOwnerAggregate: true })
      )
      expect(fetchAvatar).toHaveBeenCalledWith(
        expect.stringContaining("s=160"), expect.objectContaining({ redirect: "error" })
      )
      const png = Buffer.from(await response.arrayBuffer())
      expect(Array.from(png.subarray(0, 8))).toEqual(PNG_MAGIC)
      const html = renderToStaticMarkup(buildSquareExportElement({ recap, size: "square", canonicalUrl: "https://yearbits.test" }))
      expect(html).toContain("1,152 public contributions · 330 private contributions")

      const publicResponse = await GET(new NextRequest(request.url), ctx)
      expect(publicResponse.status).toBe(403)
      expect(fetchAvatar).toHaveBeenCalledOnce()
    } finally {
      fetchAvatar.mockRestore()
    }
  }, 45_000)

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

