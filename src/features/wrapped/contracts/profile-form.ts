import { z } from "zod"

import { MIN_SUPPORTED_YEAR } from "@/config/app"
import { platformIdSchema } from "@/features/wrapped/contracts/schemas"
import { getSupportedYearBounds } from "@/lib/dates"

const GITHUB_USERNAME_PATTERN =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

const RESERVED_GITHUB_PATHS = new Set([
  "about",
  "api",
  "apps",
  "codespaces",
  "collections",
  "enterprise",
  "events",
  "explore",
  "features",
  "issues",
  "join",
  "login",
  "logout",
  "marketplace",
  "new",
  "notifications",
  "organizations",
  "orgs",
  "pricing",
  "pulls",
  "search",
  "settings",
  "signup",
  "sponsors",
  "stars",
  "topics",
  "trending",
  "users",
  "watching",
])

/**
 * Provider-neutral client-side parser for profile lookup form inputs.
 * Mirrors GitHub's canonical username and profile URL rules while preserving
 * strict isolation between wrapped/landing and concrete provider packages.
 */
export function parseProfileUsernameInput(
  rawInput: string
):
  | { ok: true; username: string; normalizedUsername: string }
  | { ok: false; message: string } {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    return { ok: false, message: "Enter a GitHub username or profile URL." }
  }

  if (/\s/.test(trimmed)) {
    return {
      ok: false,
      message: "GitHub usernames and profile URLs cannot contain spaces.",
    }
  }

  if (
    trimmed.includes("://") ||
    trimmed.includes("/") ||
    trimmed.includes(".") ||
    trimmed.includes("?") ||
    trimmed.includes("#")
  ) {
    let parsedUrl: URL
    try {
      parsedUrl = new URL(trimmed)
    } catch {
      return {
        ok: false,
        message:
          "Enter a GitHub username or canonical https://github.com/username URL.",
      }
    }

    if (parsedUrl.protocol !== "https:") {
      return {
        ok: false,
        message: "GitHub profile URLs must use https://github.com/username.",
      }
    }

    if (parsedUrl.hostname.toLowerCase() !== "github.com") {
      return {
        ok: false,
        message: "Only https://github.com profile URLs are supported.",
      }
    }

    if (parsedUrl.search || parsedUrl.hash) {
      return {
        ok: false,
        message:
          "GitHub profile URLs cannot include query parameters or fragments.",
      }
    }

    const segments = parsedUrl.pathname.split("/").filter(Boolean)
    if (segments.length !== 1) {
      return {
        ok: false,
        message:
          "Enter a profile URL (https://github.com/username), not a repository or subpath.",
      }
    }

    const candidate = segments[0]
    if (RESERVED_GITHUB_PATHS.has(candidate.toLowerCase())) {
      return {
        ok: false,
        message: `"${candidate}" is a reserved GitHub path, not a profile username.`,
      }
    }

    if (!GITHUB_USERNAME_PATTERN.test(candidate)) {
      return {
        ok: false,
        message: "Invalid GitHub username syntax in profile URL.",
      }
    }

    return {
      ok: true,
      username: candidate,
      normalizedUsername: candidate.toLowerCase(),
    }
  }

  if (RESERVED_GITHUB_PATHS.has(trimmed.toLowerCase())) {
    return {
      ok: false,
      message: `"${trimmed}" is a reserved GitHub path, not a profile username.`,
    }
  }

  if (!GITHUB_USERNAME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      message:
        "Usernames must be 1–39 alphanumeric characters or single internal hyphens.",
    }
  }

  return {
    ok: true,
    username: trimmed,
    normalizedUsername: trimmed.toLowerCase(),
  }
}

export function getSupportedYearsDescending(
  now: Date = new Date(),
  minYear: number = MIN_SUPPORTED_YEAR
): number[] {
  const { min, max } = getSupportedYearBounds(now, minYear)
  const years: number[] = []
  for (let year = max; year >= min; year -= 1) {
    years.push(year)
  }
  return years
}

export function createProfileLookupSchema(
  now: Date = new Date(),
  minYear: number = MIN_SUPPORTED_YEAR
) {
  const { min, max } = getSupportedYearBounds(now, minYear)

  return z.object({
    platform: platformIdSchema,
    username: z
      .string()
      .trim()
      .superRefine((value, ctx) => {
        const parsed = parseProfileUsernameInput(value)
        if (!parsed.ok) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: parsed.message,
          })
        }
      }),
    year: z.coerce
      .number()
      .int("Select a valid calendar year.")
      .min(min, `Year must be ${min} or later.`)
      .max(max, `Future year ${max + 1}+ is not available yet.`),
  })
}

export type ProfileLookupFormValues = z.infer<
  ReturnType<typeof createProfileLookupSchema>
>

