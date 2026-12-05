import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { CinematicLandscape } from "@/components/ui/cinematic-landscape"
import { EMPTY_STORY_WORLD } from "@/features/story-player/lib/story-manifest"

import {
  sampleEnvironmentFrame,
  type EnvironmentFrameInput,
} from "./story-environment"

describe("frame-driven cinematic environment", () => {
  const state = {
    ...EMPTY_STORY_WORLD,
    flowers: 8,
    season: "spring",
    sky: "day",
  } as const
  const input: EnvironmentFrameInput = {
    frame: 195,
    fps: 30,
    progress: 0.4,
    sceneId: "garden",
    previousId: "arrival",
    world: state,
    targetWorld: { ...state, flowers: 16 },
    seed: 381,
  }

  it("reconstructs sprites independently of frame order", () => {
    const first = sampleEnvironmentFrame(input)
    const later = sampleEnvironmentFrame({ ...input, frame: 270 })
    expect(later.petals).not.toEqual(first.petals)
    expect(later.steam).not.toEqual(first.steam)
    expect(sampleEnvironmentFrame(JSON.parse(JSON.stringify(input)))).toEqual(
      first
    )
    expect(first.flowers[0].growth).toBe(1)
    const draw = (frame: number) =>
      renderToStaticMarkup(createElement(CinematicLandscape, { ...input, frame, calendar: [] }))
    const initialSvg = draw(195)
    expect(draw(270)).not.toBe(initialSvg)
    expect(draw(195)).toBe(initialSvg)
  })

  it("freezes ambient motion with reduced motion and selects a distinct night or departure cat pose", () => {
    const night = { ...state, sky: "night" } as const
    const settled = {
      ...input,
      progress: 1,
      sceneId: "clock",
      world: night,
      reducedMotion: true,
    } as const
    expect(sampleEnvironmentFrame(settled).cat.pose).toBe("sleep")
    expect(sampleEnvironmentFrame({ ...settled, frame: 290 })).toEqual(
      sampleEnvironmentFrame(settled)
    )
    expect(
      sampleEnvironmentFrame({ ...input, progress: 0.04, sceneId: "departure" })
        .cat.pose
    ).toBe("stretch")
  })

  it("walks actors across the bridge deck and keeps rhythm grounded on the right bank", () => {
    const midCrossing = sampleEnvironmentFrame({
      ...input,
      sceneId: "bridge",
      previousId: "seasons",
      progress: 0.93,
      world: { ...state, bridge: 6 },
      targetWorld: { ...state, bridge: 6 },
    })
    expect(midCrossing.actor.x).toBeGreaterThanOrEqual(137)
    expect(midCrossing.actor.x).toBeLessThanOrEqual(205)
    expect(midCrossing.actor.y).toBeLessThanOrEqual(132)
    expect(midCrossing.cat.x).toBeLessThan(midCrossing.actor.x)
    expect(midCrossing.cat.x).toBeGreaterThanOrEqual(137)
    expect(midCrossing.cat.y).toBeLessThanOrEqual(133)

    const rhythmSettled = sampleEnvironmentFrame({
      ...input,
      sceneId: "rhythm",
      previousId: "projects",
      progress: 1,
    })
    expect(rhythmSettled.actor.x).toBeGreaterThanOrEqual(205)
    expect(rhythmSettled.actor.y).toBeLessThan(150)

    const renderAtTime = (animationTimeSeconds: number) =>
      renderToStaticMarkup(
        createElement(CinematicLandscape, {
          ...input,
          animationTimeSeconds,
          calendar: [],
        })
      )
    expect(renderAtTime(1.5)).not.toBe(renderAtTime(4.2))
    expect(renderAtTime(1.5)).toBe(renderAtTime(1.5))
    const firstBird = (time: number) =>
      renderAtTime(time).match(/translate\(([^ ]+) (\d+)\)" data-story-bird=""><path d="([^"]+)"[^>]*><\/path><path d="([^"]+)"/)?.slice(2)
    const early = firstBird(1.5)
    const later = firstBird(1.6)
    expect(early).toBeDefined()
    expect(later?.slice(0, 2)).toEqual(early?.slice(0, 2))
    expect(later?.[2]).not.toBe(early?.[2])

    const withSceneStats = renderToStaticMarkup(
      createElement(CinematicLandscape, {
        ...input,
        sceneId: "clock",
        world: { ...state, clockHour: 22, sky: "night" },
        displayName: "Merajul Haque",
        username: "haquedot",
        year: 2026,
        timezone: "Asia/Kolkata",
        facts: [{ label: "Peak commit hour", value: "10:00 PM Asia/Kolkata" }],
        calendar: [],
      })
    )
    expect(withSceneStats).toContain("Merajul Haque")
    expect(withSceneStats).toContain("@haquedot")
    expect(withSceneStats).toContain("10:00 PM")
  })
})
