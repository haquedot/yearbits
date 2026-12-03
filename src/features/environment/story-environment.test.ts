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
})
