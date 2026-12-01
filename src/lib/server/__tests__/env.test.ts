import { describe, expect, it } from "vitest"

import {
  assertProductionRequirements,
  parseServerEnv,
} from "@/lib/server/env"

describe("Server environment validation", () => {
  it("parses safely in CI without live provider or Redis credentials", () => {
    const parsed = parseServerEnv({
      NODE_ENV: "test",
      APP_URL: "http://localhost:3000/",
    })

    expect(parsed.GITHUB_TOKEN).toBeUndefined()
    expect(parsed.CACHE_REDIS_URL).toBeUndefined()
    expect(parsed.APP_URL).toBe("http://localhost:3000")
    expect(parsed.WRAPPED_MIN_YEAR).toBe(2008)
    expect(parsed.WRAPPED_GENERATION_LIMIT_PER_MINUTE).toBe(10)

    const prodCheck = assertProductionRequirements(parsed)
    expect(prodCheck.hasGitHubToken).toBe(false)
    expect(prodCheck.hasSharedCache).toBe(false)
    expect(prodCheck.missingForProduction).toContain("GITHUB_TOKEN")
  })

  it("rejects unsafe Redis URL schemes", () => {
    expect(() =>
      parseServerEnv({
        CACHE_REDIS_URL: "ftp://invalid-redis.example.com",
      })
    ).toThrow()
  })
})

