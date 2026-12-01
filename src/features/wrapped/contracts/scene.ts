import type { Coverage } from "@/features/wrapped/contracts/provider"

export interface BreakdownItem {
  label: string
  value: number | null
  unit?: string
  coverage: Coverage
}

export type Scene =
  | {
      id: string
      kind: "hero"
      title: string
      subtitle?: string
      badge?: string
    }
  | {
      id: string
      kind: "metric"
      title: string
      subtitle?: string
      metricIds: string[]
    }
  | {
      id: string
      kind: "chart"
      title: string
      subtitle?: string
      seriesId: string
      chartType?: "bar" | "line" | "area"
    }
  | {
      id: string
      kind: "heatmap"
      title: string
      subtitle?: string
      seriesId: string
      metricIds?: string[]
    }
  | {
      id: string
      kind: "breakdown"
      title: string
      subtitle?: string
      items: BreakdownItem[]
    }
  | {
      id: string
      kind: "message"
      title: string
      description: string
      tone?: "neutral" | "info" | "warning"
    }
  | {
      id: string
      kind: "summary"
      title: string
      subtitle?: string
      metricIds: string[]
    }

export type SceneKind = Scene["kind"]

