import "server-only"

import type {
  PlatformId,
  RecapRequest,
} from "@/features/wrapped/contracts/provider"
import type { Recap } from "@/features/wrapped/contracts/recap"
import { recapRequestSchema } from "@/features/wrapped/contracts/schemas"
import {
  getPlatformMetadata,
  isPlatformEnabled,
} from "@/features/wrapped/registry/platforms"
import {
  defaultProviderRegistry,
  type ProviderRegistry,
} from "@/features/wrapped/registry/providers.server"
import { buildUtcYearPeriod, isSupportedYear } from "@/lib/dates"
import { AppError } from "@/lib/errors"

export interface GenerateRecapInput {
  platform: PlatformId
  username: string
  year: number
}

export interface GenerateRecapOptions {
  registry?: ProviderRegistry
  now?: () => Date
  isPlatformAllowed?: (platformId: PlatformId) => boolean
}

/**
 * Provider-neutral recap orchestration entry point shared by Route Handlers and Server Components.
 */
export async function generateRecap(
  input: GenerateRecapInput,
  options: GenerateRecapOptions = {}
): Promise<Recap> {
  const now = (options.now ?? (() => new Date()))()
  const registry = options.registry ?? defaultProviderRegistry
  const isAllowed = options.isPlatformAllowed ?? isPlatformEnabled

  const metadata = getPlatformMetadata(input.platform)
  if (!metadata || !isAllowed(input.platform)) {
    throw new AppError({
      code: "PLATFORM_DISABLED",
      message: `${metadata?.name ?? input.platform} is not currently available.`,
    })
  }

  if (!isSupportedYear(input.year, now, metadata.minYear)) {
    throw new AppError({
      code: "UNSUPPORTED_YEAR",
      message: `Year ${input.year} is outside the supported UTC range (${metadata.minYear}–${now.getUTCFullYear()}).`,
    })
  }

  const provider = registry.get(input.platform)
  const normalizedUsername = provider.normalizeUsername(input.username)
  const period = buildUtcYearPeriod(input.year, now)

  const parsedRequest: RecapRequest = recapRequestSchema.parse({
    platform: input.platform,
    username: normalizedUsername,
    period,
    visibility: "public",
  })

  return provider.generate(parsedRequest)
}

