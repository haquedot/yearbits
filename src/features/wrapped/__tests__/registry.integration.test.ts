import { describe, expect, it, vi } from "vitest"

import { createFakeLeetCodeProvider } from "@/features/wrapped/__tests__/fixtures/fake-provider"
import { createProviderRegistry } from "@/features/wrapped/registry/providers.server"
import { generateRecap } from "@/features/wrapped/server/generate-recap"
import { AppError } from "@/lib/errors"

describe("Provider registry and orchestration isolation", () => {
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

