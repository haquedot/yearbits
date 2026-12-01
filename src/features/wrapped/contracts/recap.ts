import type {
  Coverage,
  Period,
  PlatformId,
} from "@/features/wrapped/contracts/provider"
import type { Scene } from "@/features/wrapped/contracts/scene"

export interface Metric {
  id: string
  label: string
  value: number | string | null
  unit?: string
  coverage: Coverage
  source: string
  definition: string
}

export interface PublicProfile {
  id: string
  username: string
  displayName: string
  avatarUrl?: string
  profileUrl: string
}

export interface SeriesPoint {
  x: string
  y: number | null
  level?: 0 | 1 | 2 | 3 | 4 | "unknown" | "future"
  label?: string
}

export interface DataSeries {
  label: string
  points: SeriesPoint[]
}

export interface Recap {
  schemaVersion: 1
  algorithmVersion: string
  platform: PlatformId
  profile: PublicProfile
  period: Period
  coverage: Coverage
  generatedAt: string
  metrics: Metric[]
  series: Record<string, DataSeries>
  scenes: Scene[]
  warnings: string[]
}

