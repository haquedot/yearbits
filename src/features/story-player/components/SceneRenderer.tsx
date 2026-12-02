"use client"

import { BreakdownScene } from "@/features/story-player/components/scenes/BreakdownScene"
import { ChartScene } from "@/features/story-player/components/scenes/ChartScene"
import { HeatmapScene } from "@/features/story-player/components/scenes/HeatmapScene"
import { HeroScene } from "@/features/story-player/components/scenes/HeroScene"
import { MessageScene } from "@/features/story-player/components/scenes/MessageScene"
import { MetricScene } from "@/features/story-player/components/scenes/MetricScene"
import { SummaryScene } from "@/features/story-player/components/scenes/SummaryScene"
import type { Recap, Scene } from "@/features/wrapped"

export interface SceneRendererProps {
  recap: Recap
  scene: Scene
  hasStarted: boolean
  isDemo?: boolean
  appBaseUrl?: string
  onStart: () => void
  onReplay: () => void
}

export function SceneRenderer({
  recap,
  scene,
  hasStarted,
  isDemo = false,
  appBaseUrl,
  onStart,
  onReplay,
}: SceneRendererProps) {
  switch (scene.kind) {
    case "hero":
      return (
        <HeroScene
          recap={recap}
          scene={scene}
          hasStarted={hasStarted}
          onStart={onStart}
        />
      )
    case "metric":
      return <MetricScene recap={recap} scene={scene} />
    case "heatmap":
      return <HeatmapScene recap={recap} scene={scene} />
    case "chart":
      return <ChartScene recap={recap} scene={scene} />
    case "breakdown":
      return <BreakdownScene scene={scene} />
    case "message":
      return <MessageScene recap={recap} scene={scene} />
    case "summary":
      return (
        <SummaryScene
          recap={recap}
          scene={scene}
          isDemo={isDemo}
          appBaseUrl={appBaseUrl}
          onReplay={onReplay}
        />
      )
  }
}
