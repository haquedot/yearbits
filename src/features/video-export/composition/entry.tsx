import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { VideoCompositionFrame } from "@/components/ui/video-composition-frame"
import type { VideoComposition } from "@/features/video-export/video-export"

const mount = document.getElementById("yearbits-frame")
const serialized = document.getElementById("yearbits-input")?.textContent
if (!mount || !serialized) throw new Error("Missing Yearbits composition inputs")

const composition = JSON.parse(serialized) as VideoComposition
const duration = composition.frames / composition.manifest.fps
const root = createRoot(mount)
let time = -1

function seek(seconds: number) {
  const quantized = Math.round(seconds * composition.manifest.fps) / composition.manifest.fps
  if (quantized === time) return
  time = quantized
  flushSync(() => root.render(<VideoCompositionFrame composition={composition} seconds={time} />))
}

// HyperFrames' runtime seeks this paused timeline from its capture clock.
const timeline = {
  duration: () => duration,
  totalDuration: () => duration,
  seek(seconds: number) { seek(seconds); return timeline },
  totalTime(seconds?: number) { return seconds === undefined ? time : timeline.seek(seconds) },
  time(seconds?: number) { return timeline.totalTime(seconds) },
  pause(seconds?: number) { if (seconds !== undefined) seek(seconds); return timeline },
  play() { return timeline },
  paused: () => true,
  timeScale: (speed?: number) => speed === undefined ? 1 : timeline,
  getChildren: () => [],
}

const target = window as Window & { __timelines?: Record<string, unknown> }
target.__timelines = { ...target.__timelines, yearbits: timeline }
seek(0)
