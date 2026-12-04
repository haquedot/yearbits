import { describe, expect, it, vi } from "vitest"

import { createFakeLeetCodeProvider } from "@/features/wrapped/__tests__/fixtures/fake-provider"
import type { RecapRequest } from "@/features/wrapped/contracts/provider"
import { SAMPLE_DEMO_RECAP } from "@/features/wrapped/fixtures/sample-recap"
import { createProviderRegistry } from "@/features/wrapped/registry/providers.server"
import { generateRecap, generateRecapWithMeta } from "@/features/wrapped/server/generate-recap"
import { AppError } from "@/lib/errors"
import { MemoryCacheStore } from "@/lib/server/cache"

describe("Provider registry and orchestration isolation", () => {
  it("keeps a public generation separate from an in-progress owner recap", async () => {
    const ownerStarted = Promise.withResolvers<void>()
    const finishOwner = Promise.withResolvers<void>()
    const generate = vi.fn(async (request: RecapRequest) => {
      if (request.visibility === "owner-aggregate") {
        ownerStarted.resolve()
        await finishOwner.promise
      }
      return {
        ...SAMPLE_DEMO_RECAP,
        warnings: [request.visibility],
      }
    })
    const registry = createProviderRegistry()
    vi.spyOn(registry, "get").mockReturnValue({
      id: "github",
      normalizeUsername: (username) => username,
      generate,
    })
    const input = { platform: "github", username: SAMPLE_DEMO_RECAP.profile.username, year: 2025 } as const
    const options = {
      registry,
      cacheStore: new MemoryCacheStore(),
      now: () => new Date("2026-06-01T00:00:00.000Z"),
    }
    const owner = generateRecapWithMeta(input, { ...options, includeOwnerAggregate: true })
    await ownerStarted.promise
    const publicRecap = generateRecapWithMeta(input, options)
    finishOwner.resolve()

    expect(await publicRecap).toMatchObject({ cacheStatus: "miss", recap: { warnings: ["public"] } })
    expect(await owner).toMatchObject({ cacheStatus: "bypass", recap: { warnings: ["owner-aggregate"] } })
    expect(await generateRecapWithMeta(input, options)).toMatchObject({
      cacheStatus: "hit", recap: { warnings: ["public"] },
    })
    expect(generate).toHaveBeenCalledTimes(2)
  })

  it("registers and executes a non-GitHub test adapter without altering core contracts", async () => {
    const registry = createProviderRegistry()
    registry.register(createFakeLeetCodeProvider())

    expect(registry.has("leetcode")).toBe(true)
    expect(registry.listIds()).toEqual(["leetcode"])

    const recap = await generateRecap(
      {
        platform: "leetcode",
        username: "  AlgoBuilder  ",
        year: 2025,
      },
      {
        registry,
        now: () => new Date("2026-06-01T00:00:00.000Z"),
        isPlatformAllowed: (id) => id === "leetcode",
      }
    )

    expect(recap.platform).toBe("leetcode")
    expect(recap.profile.username).toBe("algobuilder")
    expect(recap.metrics[0]?.id).toBe("problems-solved")
    expect(recap.metrics[0]?.value).toBe(144)
    expect(recap.scenes.map((s) => s.kind)).toEqual([
      "hero",
      "metric",
      "breakdown",
      "summary",
    ])
  })

  it("blocks disabled platforms before any provider lookup", async () => {
    const registry = createProviderRegistry()
    const getProvider = vi.spyOn(registry, "get")

    await expect(
      generateRecap(
        {
          platform: "instagram",
          username: "algobuilder",
          year: 2025,
        },
        {
          registry,
          now: () => new Date("2026-06-01T00:00:00.000Z"),
        }
      )
    ).rejects.toMatchObject({
      code: "PLATFORM_DISABLED",
    } satisfies Partial<AppError>)
    expect(getProvider).not.toHaveBeenCalled()
  })

  it("rejects future or unsupported years server-side", async () => {
    const registry = createProviderRegistry()
    registry.register(createFakeLeetCodeProvider())

    await expect(
      generateRecap(
        {
          platform: "leetcode",
          username: "algobuilder",
          year: 2030,
        },
        {
          registry,
          now: () => new Date("2026-06-01T00:00:00.000Z"),
          isPlatformAllowed: () => true,
        }
      )
    ).rejects.toMatchObject({
      code: "UNSUPPORTED_YEAR",
    } satisfies Partial<AppError>)
  })
})

