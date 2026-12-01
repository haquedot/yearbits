import type { PlatformId } from "@/features/wrapped/contracts/provider"

export type PlatformIconName =
  | "github"
  | "code-2"
  | "briefcase"
  | "message-square"
  | "camera"

export interface PlatformCapabilities {
  publicLookup: boolean
  historicalYears: boolean
  heatmap: boolean
}

export interface PlatformMetadata {
  id: PlatformId
  name: string
  shortLabel: string
  description: string
  status: "enabled" | "coming-soon"
  enabled: boolean
  iconName: PlatformIconName
  authMode: "public" | "oauth" | "archive" | "tbd"
  minYear: number
  capabilities: PlatformCapabilities
  statusNote: string
}

export const PLATFORMS: readonly PlatformMetadata[] = [
  {
    id: "github",
    name: "GitHub",
    shortLabel: "GitHub",
    description:
      "Public contributions, activity streaks, monthly cadence, and collaboration insights.",
    status: "enabled",
    enabled: true,
    iconName: "github",
    authMode: "public",
    minYear: 2008,
    capabilities: {
      publicLookup: true,
      historicalYears: true,
      heatmap: true,
    },
    statusNote: "Available for public GitHub profiles",
  },
  {
    id: "leetcode",
    name: "LeetCode",
    shortLabel: "LeetCode",
    description:
      "Problem solving cadence, difficulty breakdown, and contest milestones.",
    status: "coming-soon",
    enabled: false,
    iconName: "code-2",
    authMode: "tbd",
    minYear: 2015,
    capabilities: {
      publicLookup: false,
      historicalYears: false,
      heatmap: false,
    },
    statusNote: "Coming soon — official API access under feasibility review",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    shortLabel: "LinkedIn",
    description:
      "Career highlights, publishing momentum, and network milestones.",
    status: "coming-soon",
    enabled: false,
    iconName: "briefcase",
    authMode: "oauth",
    minYear: 2010,
    capabilities: {
      publicLookup: false,
      historicalYears: false,
      heatmap: false,
    },
    statusNote: "Coming soon — authorized member access required",
  },
  {
    id: "twitter",
    name: "X",
    shortLabel: "X",
    description:
      "Posts, threads, and conversation cadence across the year.",
    status: "coming-soon",
    enabled: false,
    iconName: "message-square",
    authMode: "archive",
    minYear: 2010,
    capabilities: {
      publicLookup: false,
      historicalYears: false,
      heatmap: false,
    },
    statusNote: "Coming soon — archive or API access under review",
  },
  {
    id: "instagram",
    name: "Instagram",
    shortLabel: "Instagram",
    description:
      "Visual moments, reels cadence, and creative highlights.",
    status: "coming-soon",
    enabled: false,
    iconName: "camera",
    authMode: "oauth",
    minYear: 2012,
    capabilities: {
      publicLookup: false,
      historicalYears: false,
      heatmap: false,
    },
    statusNote: "Coming soon — creator insights access under review",
  },
] as const

export function getPlatformMetadata(
  platformId: string
): PlatformMetadata | undefined {
  return PLATFORMS.find((platform) => platform.id === platformId)
}

export function getEnabledPlatforms(): PlatformMetadata[] {
  return PLATFORMS.filter((platform) => platform.enabled)
}

export function isPlatformEnabled(platformId: string): boolean {
  return getPlatformMetadata(platformId)?.enabled ?? false
}

