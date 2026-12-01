import "server-only"

import { githubProvider } from "@/features/github/server/github.provider"
import type {
  PlatformId,
  RecapRequest,
  WrappedProvider,
} from "@/features/wrapped/contracts/provider"
import type { Recap } from "@/features/wrapped/contracts/recap"
import { validateRecap } from "@/features/wrapped/contracts/schemas"
import { AppError } from "@/lib/errors"

export interface RegisteredProvider {
  readonly id: PlatformId
  normalizeUsername(input: string): string
  generate(request: RecapRequest): Promise<Recap>
}

/**
 * Wraps a typed WrappedProvider<Raw, Normalized> in a uniform runtime-validated interface
 * so heterogeneous providers can live in one registry without unsafe casts.
 */
export function adaptProvider<Raw, Normalized>(
  provider: WrappedProvider<Raw, Normalized>
): RegisteredProvider {
  return {
    id: provider.id,
    normalizeUsername(input: string): string {
      return provider.normalizeUsername(input)
    },
    async generate(request: RecapRequest): Promise<Recap> {
      const normalizedUsername = provider.normalizeUsername(request.username)
      const normalizedRequest: RecapRequest = {
        ...request,
        username: normalizedUsername,
      }
      const raw = await provider.fetch(normalizedRequest)
      const normalized = provider.normalize(raw, normalizedRequest)
      const recap = provider.buildRecap(normalized, normalizedRequest)
      return validateRecap(recap)
    },
  }
}

export class ProviderRegistry {
  private readonly providers = new Map<PlatformId, RegisteredProvider>()

  register<Raw, Normalized>(provider: WrappedProvider<Raw, Normalized>): this {
    const adapted = adaptProvider(provider)
    this.providers.set(adapted.id, adapted)
    return this
  }

  has(platformId: PlatformId): boolean {
    return this.providers.has(platformId)
  }

  get(platformId: PlatformId): RegisteredProvider {
    const provider = this.providers.get(platformId)
    if (!provider) {
      throw new AppError({
        code: "PLATFORM_DISABLED",
        message: `Platform "${platformId}" is not registered or is currently unavailable.`,
      })
    }
    return provider
  }

  listIds(): PlatformId[] {
    return Array.from(this.providers.keys())
  }
}

export function createProviderRegistry(): ProviderRegistry {
  return new ProviderRegistry()
}

/**
 * Default server registry wired with enabled MVP providers.
 */
export const defaultProviderRegistry = createProviderRegistry().register(
  githubProvider
)

