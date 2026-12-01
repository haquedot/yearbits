import "server-only"

import { getServerEnv } from "@/lib/server/env"

export interface CacheStore {
  get(key: string): Promise<string | null>
  set(key: string, value: string, ttlSeconds: number): Promise<void>
  del(key: string): Promise<void>
  acquireLock(
    key: string,
    ownerToken: string,
    ttlSeconds: number
  ): Promise<boolean>
  releaseLock(key: string, ownerToken: string): Promise<void>
  incrementWindow(key: string, windowSeconds: number): Promise<number>
}

interface MemoryEntry {
  value: string
  expiresAtMs: number
}

interface WindowEntry {
  count: number
  expiresAtMs: number
}

/**
 * In-memory CacheStore for local development and deterministic tests only.
 */
export class MemoryCacheStore implements CacheStore {
  private readonly entries = new Map<string, MemoryEntry>()
  private readonly locks = new Map<string, { owner: string; expiresAtMs: number }>()
  private readonly windows = new Map<string, WindowEntry>()
  private readonly now: () => number

  constructor(now: () => number = () => Date.now()) {
    this.now = now
  }

  async get(key: string): Promise<string | null> {
    const entry = this.entries.get(key)
    if (!entry) {
      return null
    }
    if (entry.expiresAtMs <= this.now()) {
      this.entries.delete(key)
      return null
    }
    return entry.value
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (ttlSeconds <= 0) {
      this.entries.delete(key)
      return
    }
    if (this.entries.size > 2000) {
      const nowMs = this.now()
      for (const [k, v] of this.entries.entries()) {
        if (v.expiresAtMs <= nowMs) {
          this.entries.delete(k)
        }
      }
    }
    this.entries.set(key, {
      value,
      expiresAtMs: this.now() + ttlSeconds * 1000,
    })
  }

  async del(key: string): Promise<void> {
    this.entries.delete(key)
  }

  async acquireLock(
    key: string,
    ownerToken: string,
    ttlSeconds: number
  ): Promise<boolean> {
    const nowMs = this.now()
    const existing = this.locks.get(key)
    if (existing && existing.expiresAtMs > nowMs) {
      return false
    }
    this.locks.set(key, {
      owner: ownerToken,
      expiresAtMs: nowMs + Math.max(1, ttlSeconds) * 1000,
    })
    return true
  }

  async releaseLock(key: string, ownerToken: string): Promise<void> {
    const existing = this.locks.get(key)
    if (existing && existing.owner === ownerToken) {
      this.locks.delete(key)
    }
  }

  async incrementWindow(key: string, windowSeconds: number): Promise<number> {
    const nowMs = this.now()
    const existing = this.windows.get(key)
    if (!existing || existing.expiresAtMs <= nowMs) {
      this.windows.set(key, {
        count: 1,
        expiresAtMs: nowMs + Math.max(1, windowSeconds) * 1000,
      })
      return 1
    }
    existing.count += 1
    return existing.count
  }
}

/**
 * Upstash-compatible HTTP REST Redis CacheStore for shared production deployments.
 * Fails safely when the remote cache is unreachable so valid requests are not blocked by cache outage.
 */
export class RedisRestCacheStore implements CacheStore {
  private readonly baseUrl: string
  private readonly token: string
  private readonly fetchFn: typeof fetch

  constructor(
    baseUrl: string,
    token: string,
    fetchFn: typeof fetch = fetch
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, "")
    this.token = token
    this.fetchFn = fetchFn
  }

  private async command<T = unknown>(parts: (string | number)[]): Promise<T | null> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 1500)
    try {
      const response = await this.fetchFn(this.baseUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parts),
        signal: controller.signal,
        cache: "no-store",
      })
      if (!response.ok) {
        return null
      }
      const json = (await response.json()) as { result?: T }
      return json.result ?? null
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  async get(key: string): Promise<string | null> {
    const result = await this.command<string | null>(["GET", key])
    return typeof result === "string" ? result : null
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (ttlSeconds <= 0) {
      await this.del(key)
      return
    }
    await this.command(["SET", key, value, "EX", Math.ceil(ttlSeconds)])
  }

  async del(key: string): Promise<void> {
    await this.command(["DEL", key])
  }

  async acquireLock(
    key: string,
    ownerToken: string,
    ttlSeconds: number
  ): Promise<boolean> {
    const result = await this.command<string | null>([
      "SET",
      key,
      ownerToken,
      "NX",
      "EX",
      Math.max(1, Math.ceil(ttlSeconds)),
    ])
    return result === "OK"
  }

  async releaseLock(key: string, ownerToken: string): Promise<void> {
    const script =
      'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end'
    await this.command(["EVAL", script, 1, key, ownerToken])
  }

  async incrementWindow(key: string, windowSeconds: number): Promise<number> {
    const count = await this.command<number>(["INCR", key])
    if (count === 1) {
      await this.command(["EXPIRE", key, Math.max(1, Math.ceil(windowSeconds))])
    }
    return typeof count === "number" ? count : 1
  }
}

let defaultStore: CacheStore | null = null

export function getDefaultCacheStore(): CacheStore {
  if (defaultStore) {
    return defaultStore
  }
  const env = getServerEnv()
  if (
    env.CACHE_REDIS_URL &&
    env.CACHE_REDIS_TOKEN &&
    env.CACHE_REDIS_URL.startsWith("https://")
  ) {
    defaultStore = new RedisRestCacheStore(
      env.CACHE_REDIS_URL,
      env.CACHE_REDIS_TOKEN
    )
  } else {
    defaultStore = new MemoryCacheStore()
  }
  return defaultStore
}

