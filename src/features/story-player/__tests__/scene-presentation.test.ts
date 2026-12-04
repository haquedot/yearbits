import { describe, expect, it } from "vitest"

import {
  buildSummaryDeck,
  SCENE_META,
  splitSceneFacts,
} from "@/features/story-player/lib/scene-presentation"
import {
  EMPTY_STORY_WORLD,
  type CinematicScene,
  type StoryFact,
} from "@/features/story-player/lib/story-manifest"

const SUMMARY_FACTS: StoryFact[] = [
  { label: "Contributions", value: 3600 },
  { label: "Commits", value: 113 },
  { label: "Active days", value: 326 },
  { label: "Longest streak", value: 304, unit: "days" },
  { label: "Consistency", value: 97, unit: "%" },
  { label: "Most active month", value: "Nov 2026" },
  { label: "Pull requests opened", value: 14 },
  { label: "Pull requests merged in the year", value: 12 },
  { label: "Year-opened PRs merged by cutoff", value: 86, unit: "%" },
  { label: "Pull request reviews", value: 9 },
  { label: "Top measured public project", value: "haquedot/yearbits" },
  { label: "Most active commit weekday", value: "Sunday" },
  { label: "Peak accessible commit hour", value: "22:00 UTC" },
  { label: "Developer personality", value: "The Midnight Builder" },
]

describe("scene presentation & integrated summary deck", () => {
  it("extracts hero/secondary scene facts and provides chapter metadata for all scenes", () => {
    const bridge: CinematicScene = {
      id: "bridge",
      title: "Building bridges",
      narration: "You brought ideas together.",
      facts: [
        { label: "Pull requests opened", value: 14 },
        { label: "Pull requests merged in the year", value: 12 },
        { label: "Year-opened PRs merged by cutoff", value: 86, unit: "%" },
      ],
      startFrame: 0,
      durationFrames: 180,
      world: EMPTY_STORY_WORLD,
    }

    expect(SCENE_META.arrival.chapter).toContain("OPENING")
    expect(SCENE_META.departure.chapter).toContain("SUMMARY")
    const split = splitSceneFacts(bridge)
    expect(split.hero?.value).toBe(14)
    expect(split.secondary).toHaveLength(2)
  })

  it("groups final scene facts into cohesive integrated summary cards", () => {
    const deck = buildSummaryDeck(SUMMARY_FACTS)
    expect(deck.headline?.value).toBe(3600)
    expect(deck.personality?.value).toBe("The Midnight Builder")
    expect(deck.groups.map((group) => group.id)).toEqual([
      "pace",
      "collaboration",
      "craft",
    ])
    expect(deck.groups[0].items.map((item) => item.label)).toContain("Busiest month")
    expect(deck.groups[1].items.map((item) => item.label)).toContain("Merge rate")
    expect(deck.groups[2].items.find((item) => item.label === "Top project")?.mono).toBe(true)
  })
})
