export const APP_NAME = "Yearbits"

export const APP_TAGLINE = "One place. Every profile. Your entire year."

export const APP_DESCRIPTION =
  "Generate your personalized GitHub year in review with beautiful, shareable insights."

export const OG_IMAGE_PATH = "/assets/og/yearbits-og.jpg" as const

export const AUTHOR_PROFILE = {
  name: "Merajul Haque",
  githubHandle: "haquedot",
  githubUrl: "https://github.com/haquedot",
  portfolioUrl: "https://merajulhaque.com/",
  linkedinUrl: "https://linkedin.com/in/haquedot",
  xUrl: "https://x.com/haquedot",
} as const

export const AUTHOR_SOCIALS = [
  {
    id: "portfolio",
    label: "Portfolio",
    href: AUTHOR_PROFILE.portfolioUrl,
    ariaLabel: "Merajul Haque portfolio website",
  },
  {
    id: "github",
    label: "GitHub",
    href: AUTHOR_PROFILE.githubUrl,
    ariaLabel: "Merajul Haque on GitHub",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: AUTHOR_PROFILE.linkedinUrl,
    ariaLabel: "Merajul Haque on LinkedIn",
  },
  {
    id: "x",
    label: "X",
    href: AUTHOR_PROFILE.xUrl,
    ariaLabel: "Merajul Haque on X",
  },
] as const

export const MIN_SUPPORTED_YEAR = 2008

export const DEFAULT_TIMEZONE = "UTC" as const

export const SCHEMA_VERSION = 1 as const

export const ALGORITHM_VERSION = "2026.2.1"

export const TRUSTED_AVATAR_HOSTS = ["avatars.githubusercontent.com"] as const

export const DEFAULT_APP_URL = "http://localhost:3000"

/**
 * Normalizes the application base URL and strips any trailing slash.
 */
export function normalizeAppUrl(rawUrl?: string): string {
  const candidate = rawUrl?.trim() || DEFAULT_APP_URL
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_APP_URL
    }
    return parsed.toString().replace(/\/+$/, "")
  } catch {
    return DEFAULT_APP_URL
  }
}
