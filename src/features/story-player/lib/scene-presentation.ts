import type {
  CinematicScene,
  CinematicSceneId,
  StoryFact,
} from "@/features/story-player/lib/story-manifest"

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
})

export type SceneAccentTone =
  | "coral"
  | "success"
  | "info"
  | "warning"
  | "primary"

export const SCENE_META: Record<
  CinematicSceneId,
  { chapter: string; accent: SceneAccentTone; summaryHint?: string }
> = {
  arrival: { chapter: "CH 01 · OPENING", accent: "coral" },
  garden: { chapter: "CH 02 · GARDEN", accent: "success" },
  trail: { chapter: "CH 03 · STREAK PATH", accent: "warning" },
  seasons: { chapter: "CH 04 · SEASONS", accent: "info" },
  bridge: { chapter: "CH 05 · BRIDGES", accent: "coral" },
  village: { chapter: "CH 06 · VILLAGE", accent: "success" },
  projects: { chapter: "CH 07 · WORLDS", accent: "primary" },
  rhythm: { chapter: "CH 08 · CADENCE", accent: "info" },
  clock: { chapter: "CH 09 · SKY CLOCK", accent: "warning" },
  badge: { chapter: "CH 10 · IDENTITY", accent: "primary" },
  finale: { chapter: "CH 11 · WORLD FINALE", accent: "primary" },
  departure: { chapter: "CH 12 · YEAR SUMMARY", accent: "coral" },
}

export function formatStoryFactValue(fact: StoryFact): string {
  const formatted =
    typeof fact.value === "number"
      ? numberFormat.format(fact.value)
      : fact.value
  if (fact.unit === "%") {
    return `${formatted}%`
  }
  return fact.unit ? `${formatted} ${fact.unit}` : String(formatted)
}

export function formatCompactStoryValue(fact: StoryFact): string {
  const formatted =
    typeof fact.value === "number"
      ? numberFormat.format(fact.value)
      : String(fact.value)
  return fact.unit === "%" ? `${formatted}%` : formatted
}

export function splitSceneFacts(scene: CinematicScene): {
  hero: StoryFact | undefined
  secondary: StoryFact[]
} {
  if (scene.facts.length === 0) {
    return { hero: undefined, secondary: [] }
  }
  const [hero, ...secondary] = scene.facts
  return { hero, secondary }
}

export interface SummaryCardGroup {
  id: "pace" | "collaboration" | "craft" | "other"
  title: string
  tone: SceneAccentTone
  items: { label: string; value: string; mono?: boolean }[]
}

export interface IntegratedSummaryDeck {
  headline: StoryFact | undefined
  personality: StoryFact | undefined
  groups: SummaryCardGroup[]
}

const PACE_LABELS = new Map<string, string>([
  ["Commits", "Commits"],
  ["Active days", "Active days"],
  ["Longest streak", "Longest streak"],
  ["Longest observed streak", "Observed streak"],
  ["Consistency", "Consistency"],
  ["Most active month", "Busiest month"],
  ["Most active observed month", "Busiest month"],
])

const COLLAB_LABELS = new Map<string, string>([
  ["Pull requests opened", "PRs opened"],
  ["Pull requests merged in the year", "PRs merged"],
  ["Year-opened PRs merged by cutoff", "Merge rate"],
  ["Pull request reviews", "PR reviews"],
  ["Issues opened", "Issues opened"],
  ["Authored issues closed", "Authored closed"],
  ["Issues personally closed", "Issues closed"],
])

const CRAFT_LABELS = new Map<string, string>([
  ["Top measured public project", "Top project"],
  ["Most active commit weekday", "Peak weekday"],
  ["Peak accessible commit hour", "Peak hour"],
])

export function buildSummaryDeck(facts: StoryFact[]): IntegratedSummaryDeck {
  let headline: StoryFact | undefined
  let personality: StoryFact | undefined

  const pace: SummaryCardGroup["items"] = []
  const collaboration: SummaryCardGroup["items"] = []
  const craft: SummaryCardGroup["items"] = []
  const other: SummaryCardGroup["items"] = []

  for (const fact of facts) {
    if (fact.label === "Contributions" && !headline) {
      headline = fact
      continue
    }
    if (fact.label === "Developer personality" && !personality) {
      personality = fact
      continue
    }

    const paceLabel = PACE_LABELS.get(fact.label)
    if (paceLabel) {
      pace.push({ label: paceLabel, value: formatStoryFactValue(fact) })
      continue
    }

    const collabLabel = COLLAB_LABELS.get(fact.label)
    if (collabLabel) {
      collaboration.push({
        label: collabLabel,
        value: formatStoryFactValue(fact),
      })
      continue
    }

    const craftLabel = CRAFT_LABELS.get(fact.label)
    if (craftLabel) {
      craft.push({
        label: craftLabel,
        value: formatStoryFactValue(fact),
        mono: fact.label === "Top measured public project",
      })
      continue
    }

    other.push({ label: fact.label, value: formatStoryFactValue(fact) })
  }

  const groups: SummaryCardGroup[] = []
  if (pace.length > 0) {
    groups.push({ id: "pace", title: "Activity & Pace", tone: "success", items: pace })
  }
  if (collaboration.length > 0) {
    groups.push({
      id: "collaboration",
      title: "Collaboration",
      tone: "coral",
      items: collaboration,
    })
  }
  if (craft.length > 0) {
    groups.push({ id: "craft", title: "Worlds & Habits", tone: "info", items: craft })
  }
  if (other.length > 0) {
    groups.push({ id: "other", title: "Highlights", tone: "warning", items: other })
  }

  return { headline, personality, groups }
}

