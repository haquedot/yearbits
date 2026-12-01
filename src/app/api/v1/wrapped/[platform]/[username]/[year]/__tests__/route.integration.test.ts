// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mockGenerate = vi.fn()

vi.mock("@/features/wrapped/server/generate-recap", () => ({
  generateRecapWithMeta: (...args: unknown[]) => mockGenerate(...args),
}))

import { GET } from "@/app/api/v1/wrapped/[platform]/[username]/[year]/route"
import { AppError } from "@/lib/errors"

function makeContext(params: {
  platform: string
  username: string
  year: string
}) {
  return {
    params: Promise.resolve(params),
  } as Parameters<typeof GET>[1]
}

describe("GET /api/v1/wrapped/[platform]/[username]/[year]", () => {
  beforeEach(() => {
    mockGenerate.mockReset()
  })

  it("returns 200 sanitized recap with noindex and cache headers", async () => {
    const sampleRecap = {
      schemaVersion: 1,
      algorithmVersion: "2026.1.0",
      platform: "github",
      profile: {
        id: "github:octocat",
        username: "octocat",
        displayName: "OctoCat",
        profileUrl: "https://github.com/octocat",
      },
      period: {
        year: 2025,
        start: "2025-01-01T00:00:00.000Z",
        endExclusive: "2026-01-01T00:00:00.000Z",
        asOf: "2026-01-01T00:00:00.000Z",
        timezone: "UTC",
        isYearToDate: false,
      },
      coverage: "complete",
      generatedAt: "2026-01-02T00:00:00.000Z",
      metrics: [],
      series: {},
      scenes: [],
      warnings: [],
    }
    mockGenerate.mockResolvedValue({
      recap: sampleRecap,
      cacheStatus: "hit",
      correlationId: "req-1",
    })

    const req = new NextRequest(
      "http://localhost:3000/api/v1/wrapped/github/octocat/2025"
    )
    const res = await GET(
      req,
      makeContext({ platform: "github", username: "octocat", year: "2025" })
    )

    expect(res.status).toBe(200)
    expect(res.headers.get("X-Cache")).toBe("HIT")
    expect(res.headers.get("X-Robots-Tag")).toContain("noindex")
    expect(res.headers.get("X-Request-Id")).toBeTruthy()
    expect(await res.json()).toEqual(sampleRecap)
  })

  it("rejects unknown platforms and invalid years cleanly", async () => {
    const req1 = new NextRequest(
      "http://localhost:3000/api/v1/wrapped/unknown/octocat/2025"
    )
    const res1 = await GET(
      req1,
      makeContext({ platform: "unknown", username: "octocat", year: "2025" })
    )
    expect(res1.status).toBe(404)

    const req2 = new NextRequest(
      "http://localhost:3000/api/v1/wrapped/github/octocat/2099"
    )
    const res2 = await GET(
      req2,
      makeContext({ platform: "github", username: "octocat", year: "2099" })
    )
    expect(res2.status).toBe(400)
    const body2 = (await res2.json()) as { error: { code: string } }
    expect(body2.error.code).toBe("UNSUPPORTED_YEAR")
  })

  it("maps AppError 429 with Retry-After and hides internal details", async () => {
    mockGenerate.mockRejectedValue(
      new AppError({
        code: "PROVIDER_RATE_LIMITED",
        message: "GitHub is temporarily busy. Try again later.",
        retryAfterSeconds: 30,
      })
    )

    const req = new NextRequest(
      "http://localhost:3000/api/v1/wrapped/github/octocat/2025"
    )
    const res = await GET(
      req,
      makeContext({ platform: "github", username: "octocat", year: "2025" })
    )

    expect(res.status).toBe(429)
    expect(res.headers.get("Retry-After")).toBe("30")
    expect(res.headers.get("Cache-Control")).toBe("no-store")
    const body = (await res.json()) as { error: { code: string; retryable: boolean } }
    expect(body.error.code).toBe("PROVIDER_RATE_LIMITED")
    expect(body.error.retryable).toBe(true)
  })
})

