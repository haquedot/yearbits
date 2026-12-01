import { AppError } from "@/lib/errors"

/**
 * GitHub username syntax:
 * 1-39 characters, alphanumeric or single internal hyphens, no leading/trailing hyphen.
 */
export const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

const RESERVED_GITHUB_PROFILE_PATHS = new Set([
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

export interface ParsedGitHubInput {
  lookupLogin: string
  normalizedUsername: string
  source: "username" | "url"
}

/**
 * Parses and validates either a GitHub username or canonical https://github.com/{username} profile URL.
 * Rejects repository URLs, other hosts, non-HTTPS URLs, query parameters, and invalid usernames.
 */
export function parseGitHubUsernameInput(rawInput: string): ParsedGitHubInput {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    throw new AppError({
      code: "INVALID_INPUT",
      message: "Enter a GitHub username or profile URL.",
    })
  }

  if (/\s/.test(trimmed)) {
    throw new AppError({
      code: "INVALID_INPUT",
      message: "GitHub usernames and profile URLs cannot contain spaces.",
    })
  }

  // Handle URL-like inputs strictly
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
      throw new AppError({
        code: "INVALID_INPUT",
        message:
          "Enter a valid GitHub username or canonical https://github.com/username URL.",
      })
    }

    if (parsedUrl.protocol !== "https:") {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "GitHub profile URLs must use https://github.com/username.",
      })
    }

    if (parsedUrl.hostname.toLowerCase() !== "github.com") {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "Only https://github.com profile URLs are supported.",
      })
    }

    if (
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.port ||
      parsedUrl.search ||
      parsedUrl.hash
    ) {
      throw new AppError({
        code: "INVALID_INPUT",
        message:
          "Provide a clean https://github.com/username profile URL without query parameters or fragments.",
      })
    }

    const segments = parsedUrl.pathname.split("/").filter(Boolean)
    if (segments.length !== 1) {
      throw new AppError({
        code: "INVALID_INPUT",
        message:
          "Repository and subpath URLs are not supported. Enter a GitHub profile URL or username.",
      })
    }

    const candidate = segments[0] ?? ""
    if (
      !GITHUB_USERNAME_REGEX.test(candidate) ||
      RESERVED_GITHUB_PROFILE_PATHS.has(candidate.toLowerCase())
    ) {
      throw new AppError({
        code: "INVALID_INPUT",
        message: "The GitHub profile URL does not contain a valid username.",
      })
    }

    return {
      lookupLogin: candidate,
      normalizedUsername: candidate.toLowerCase(),
      source: "url",
    }
  }

  if (!GITHUB_USERNAME_REGEX.test(trimmed)) {
    throw new AppError({
      code: "INVALID_INPUT",
      message:
        "GitHub usernames must be 1–39 alphanumeric characters or single hyphens.",
    })
  }

  return {
    lookupLogin: trimmed,
    normalizedUsername: trimmed.toLowerCase(),
    source: "username",
  }
}

