// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import {
  EMPTY_STORY_WORLD,
  STORY_FPS,
  type StoryManifest,
} from "@/features/story-player/lib/story-manifest"

import { StoryAudioPlayer } from "./story-audio-player"
import { buildStoryAudioTimeline, planAudioClip } from "./story-audio-timeline"

const manifest: StoryManifest = {
  version: 1,
  fps: STORY_FPS,
  totalFrames: 540,
  year: 2026,
  seed: 17,
  timezone: "UTC",
  coverage: "partial",
  scope: "public",
  calendar: [],
  scenes: [
    {
      id: "arrival",
      title: "",
      narration: "",
      facts: [],
      startFrame: 0,
      durationFrames: 150,
      world: { ...EMPTY_STORY_WORLD, sky: "morning" },
    },
    {
      id: "clock",
      title: "",
      narration: "",
      facts: [],
      startFrame: 150,
      durationFrames: 240,
      world: { ...EMPTY_STORY_WORLD, sky: "night", clockHour: 23 },
    },
    {
      id: "departure",
      title: "",
      narration: "",
      facts: [],
      startFrame: 390,
      durationFrames: 150,
      world: EMPTY_STORY_WORLD,
    },
  ],
  audioCues: [
    { frame: 0, cue: "birds" },
    { frame: 150, cue: "sky-clock" },
    { frame: 390, cue: "water-fade" },
  ],
}

describe("cinematic audio timeline", () => {
  it("builds one score with overlapping ambience, cuts omitted cues, and fades the outro", () => {
    const { duration, clips } = buildStoryAudioTimeline(manifest)
    expect(duration).toBe(18)
    expect(clips.filter(({ track }) => track === "music")).toEqual([
      expect.objectContaining({
        asset: "score",
        start: 0,
        end: 18,
        fadeOut: 3.8,
      }),
    ])
    expect(clips).toContainEqual(
      expect.objectContaining({ asset: "birds", start: 0, end: 5.8 })
    )
    expect(clips).toContainEqual(
      expect.objectContaining({ asset: "insects", start: 10.2, end: 13.8 })
    )
    expect(clips.filter(({ asset }) => asset === "water")).toEqual([
      expect.objectContaining({ start: 5, end: 18, fadeOut: 3.6 }),
    ])
    expect(clips.some(({ asset }) => asset === "bridge")).toBe(false)
    expect(clips.every(({ end }) => end <= duration)).toBe(true)
  })

  it("seeks the soundtrack and loop at the correct sample offsets with the current fade gain", () => {
    const { clips } = buildStoryAudioTimeline(manifest)
    const score = clips.find(({ asset }) => asset === "score")!
    const water = clips.find(({ asset }) => asset === "water")!
    expect(planAudioClip(score, 7, 74)).toMatchObject({
      delay: 0,
      offset: 7,
      duration: 11,
    })
    expect(planAudioClip(water, 14, 8)).toMatchObject({
      delay: 0,
      offset: 1,
      duration: 4,
    })
    expect(planAudioClip(score, 17, 74)?.gain).toBeCloseTo(0.76 / 3.8)
    expect(planAudioClip(score, 18, 74)).toBeNull()
  })

  it("keeps one scheduled score when an automatic scene advances and reschedules on an explicit seek", async () => {
    const node = () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        setTargetAtTime: vi.fn(),
      },
    })
    const scheduled: {
      start: ReturnType<typeof vi.fn>
      stop: ReturnType<typeof vi.fn>
    }[] = []
    const context = {
      currentTime: 0,
      destination: {},
      createGain: node,
      createBufferSource: () => {
        const source = { ...node(), start: vi.fn(), stop: vi.fn() }
        scheduled.push(source)
        return source
      },
      decodeAudioData: vi.fn().mockResolvedValue({ duration: 74 }),
    }
    // Each request yields an independently readable response.
    const load = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response(new ArrayBuffer(8)))
    try {
      const timeline = buildStoryAudioTimeline(manifest)
      const player = new StoryAudioPlayer(context as unknown as AudioContext)
      await player.load(timeline, new AbortController().signal)
      player.sync(timeline, 0, 1)
      const initialCount = scheduled.length
      expect(scheduled[0].start).toHaveBeenCalledWith(0.016, 0, 18)
      context.currentTime = 5.016
      player.sync(timeline, 5, 1)
      expect(scheduled).toHaveLength(initialCount)
      player.sync(timeline, 13, 2)
      expect(scheduled[0].stop).toHaveBeenCalledOnce()
      expect(scheduled[initialCount].start).toHaveBeenCalledWith(
        expect.any(Number),
        13,
        5
      )
      player.pause()
      expect(scheduled[initialCount].stop).toHaveBeenCalledOnce()
    } finally {
      load.mockRestore()
    }
  })
})
