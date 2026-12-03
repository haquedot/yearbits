import { EMPTY_STORY_WORLD, STORY_FPS, type CinematicSceneId, type StoryManifest } from "@/features/story-player/lib/story-manifest"
import { videoDimensions, type VideoComposition, type VideoExportOptions } from "@/features/video-export/video-export"

const cues = [
  ["arrival", "birds", 5], ["garden", "bloom", 6], ["trail", "footsteps", 6],
  ["seasons", "seasons", 6], ["bridge", "bridge", 6], ["village", "repair", 5],
  ["projects", "islands", 8], ["rhythm", "rhythm", 5], ["clock", "sky-clock", 8],
  ["badge", "badge", 6], ["finale", "pullback", 7], ["departure", "water-fade", 5],
] as const satisfies readonly (readonly [CinematicSceneId, string, number])[]

export function makeVideo(aspect: VideoExportOptions["aspect"] = "portrait"): VideoComposition {
  let next = 0
  const manifest: StoryManifest = {
    version: 1, fps: STORY_FPS, totalFrames: 0, seed: 840, year: 2025, timezone: "UTC",
    coverage: "complete", scope: "public", calendar: [],
    scenes: cues.map(([id, , seconds]) => {
      const startFrame = next
      const durationFrames = seconds * STORY_FPS
      next += durationFrames
      return {
        id, startFrame, durationFrames, title: id[0].toUpperCase() + id.slice(1),
        narration:
          id === "finale" || id === "departure"
            ? "You built something bigger, bit by bit."
            : "Fixture for frame-by-frame video export.",
        facts:
          id === "finale" || id === "departure"
            ? [
                { label: "Contributions", value: 3600 },
                { label: "Commits", value: 113 },
                { label: "Active days", value: 326 },
                { label: "Longest streak", value: 304, unit: "days" },
                { label: "Consistency", value: 97, unit: "%" },
                { label: "Most active month", value: "Nov 2025" },
                { label: "Pull requests opened", value: 14 },
                { label: "Pull requests merged in the year", value: 12 },
                { label: "Year-opened PRs merged by cutoff", value: 86, unit: "%" },
                { label: "Pull request reviews", value: 9 },
                { label: "Top measured public project", value: "fixture/yearbits" },
                { label: "Most active commit weekday", value: "Sunday" },
                { label: "Peak accessible commit hour", value: "10:00 PM UTC" },
                { label: "Developer personality", value: "The Midnight Builder" },
              ]
            : [{ label: "Fixture activity", value: next }],
        world: { ...EMPTY_STORY_WORLD, sky: id === "clock" ? "night" : "day", flowers: Math.floor(next / 100), clockHour: id === "clock" ? 22 : null },
      }
    }),
    audioCues: [],
  }
  manifest.totalFrames = next
  manifest.audioCues = cues.map(([, cue], index) => ({ frame: manifest.scenes[index].startFrame, cue }))
  return {
    manifest, username: "fixture", displayName: "Video fixture", asOf: "2025-12-31",
    aspect, size: videoDimensions(aspect, "1080p"), frames: 45,
    audio: { music: true, ambience: true, effects: true },
  }
}
