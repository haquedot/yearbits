import {
  EMPTY_STORY_WORLD,
  SEASONS,
  STORY_FPS,
  skyForHour,
  type CinematicScene,
  type CinematicSceneId,
  type StoryFact,
  type StoryManifest,
  type StoryWorld,
} from "@/features/story-player/lib/story-manifest"
import type { Coverage, Recap } from "@/features/wrapped"
import { formatHour12 } from "@/lib/timezone"

function measure(
  label: string,
  value: number | string | null | undefined,
  unit?: string
): StoryFact[] {
  return value == null ? [] : [{ label, value, unit }]
}

const scenes = {
  arrival: ["It all started with a bit", 5, "birds"],
  garden: ["You planted something extraordinary", 6, "bloom"],
  trail: ["The path you walked", 6, "footsteps"],
  seasons: ["A garden of four seasons", 6, "seasons"],
  bridge: ["Building bridges", 6, "bridge"],
  village: ["Leaving things better", 5, "repair"],
  projects: ["The worlds you created", 8, "islands"],
  rhythm: ["Your rhythm", 5, "rhythm"],
  clock: ["When the world sleeps", 8, "sky-clock"],
  badge: ["The developer you became", 6, "badge"],
  finale: ["Look how far you've come", 7, "pullback"],
  departure: ["Until next year", 5, "water-fade"],
} as const satisfies Record<CinematicSceneId, readonly [string, number, string]>

function scaleCounts(counts: number[], maximum: number) {
  const peak = Math.max(1, ...counts)
  return counts.map((count) =>
    count > 0 ? Math.max(1, Math.round((count / peak) * maximum)) : 0
  )
}

export function buildGitHubStoryManifest(recap: Recap): StoryManifest {
  const {
    overview,
    pullRequests,
    issues,
    collaboration,
    repositories,
    commitTime,
    personality,
  } = recap.insights ?? {}
  const metric = (id: string) => {
    const entry = recap.metrics.find(
      (item) => item.id === id && item.coverage !== "unavailable"
    )
    return entry?.value ?? null
  }
  const annual = overview?.totalContributions ?? metric("annual-contributions")
  const commits = overview?.commitContributions ?? metric("commit-contributions")
  const active = overview?.activeDays ?? metric("active-days")
  const streak = overview?.longestStreak ?? metric("longest-streak")
  const consistency = overview?.consistencyPercent ?? metric("consistency")
  const peakMonth = overview?.mostActiveMonth?.label ?? metric("busiest-month")
  const calendar = (recap.series.daily?.points ?? []).map(
    ({ x, y, level }) => ({ x, y, level })
  )
  const calendarAvailable = recap.coverage !== "unavailable"
  const hasMeasuredActivity = calendarAvailable && Number(annual) > 0
  const scope = overview?.privateScopeIncluded ? "owner-aggregate" : "public"
  const ranked =
    repositories?.topRepositories
      .filter((repo) => repo.visibility === "public")
      .slice(0, 5) ?? []
  const clock =
    commitTime?.coverage.status !== "unavailable" &&
    (commitTime?.accessibleCommitCount ?? 0) > 0
      ? commitTime
      : undefined
  const timezone = clock?.timezone ?? "UTC"
  const prCoverage = pullRequests?.coverage.status ?? recap.coverage
  const issueCoverage = issues?.coverage.status ?? recap.coverage
  const prs = pullRequests?.openedInYear ?? metric("pull-requests-opened")
  const merges = pullRequests?.mergedInYear
  const rate = pullRequests?.cohortMergeRatePercent
  const opened = issues?.openedInYear ?? metric("issues-opened")
  const closed = issues?.authoredClosedInYear
  const personallyClosed = issues?.personallyClosedInYear
  const reviews =
    collaboration?.pullRequestReviews ??
    pullRequests?.reviewsSubmitted ??
    metric("pr-reviews")

  const manifest: StoryManifest = {
    version: 1,
    fps: STORY_FPS,
    totalFrames: 0,
    seed: [
      ...`${recap.profile.username.toLowerCase()}:${recap.period.year}`,
    ].reduce(
      (seed, char) => Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0,
      2166136261
    ),
    year: recap.period.year,
    timezone,
    coverage: recap.coverage,
    scope,
    calendar,
    scenes: [],
    audioCues: [],
  }

  let world = EMPTY_STORY_WORLD
  function add(
    id: CinematicSceneId,
    narration: string,
    facts: StoryFact[] = [],
    patch: Partial<StoryWorld> = {},
    coverage?: Coverage,
    disclosure?: string
  ) {
    const [title, seconds, cue] = scenes[id]
    world = { ...world, ...patch }
    const scene: CinematicScene = {
      id,
      title,
      narration,
      facts,
      world,
      coverage,
      disclosure,
      startFrame: manifest.totalFrames,
      durationFrames: seconds * STORY_FPS,
    }
    manifest.scenes.push(scene)
    manifest.audioCues.push({ frame: scene.startFrame, cue })
    manifest.totalFrames += scene.durationFrames
  }

  add(
    "arrival",
    "Every great journey starts with a little bit.",
    hasMeasuredActivity
      ? [
          ...measure("Contributions", annual),
          ...measure("Active days", active),
          ...measure(
            recap.coverage === "partial"
              ? "Longest observed streak"
              : "Longest streak",
            streak,
            "days"
          ),
        ]
      : [],
    {
      sky: "morning",
    }
  )

  if (hasMeasuredActivity) {
    add(
      "garden",
      "Little efforts. Extraordinary growth.",
      measure("Contributions", annual),
      {
        flowers: Math.min(30, 3 + Math.round(Math.log2(Number(annual)) * 2.25)),
        sky: "day",
      },
      recap.coverage
    )
  }

  if (calendarAvailable && Number(active) > 0) {
    let runStart = 0
    let runLength = 0
    let bestStart = 0
    let bestLength = 0
    let activeIndex = 0
    for (const { y } of calendar) {
      if (y !== null && y > 0) {
        if (!runLength) runStart = activeIndex
        activeIndex++
        runLength++
        if (runLength > bestLength) {
          bestStart = runStart
          bestLength = runLength
        }
      } else {
        runLength = 0
      }
    }
    const stones = Math.min(32, Number(active))
    const sample = Math.max(1, activeIndex)
    add(
      "trail",
      "You built this path by showing up.",
      [
        ...measure("Active days", active),
        ...measure(
          recap.coverage === "partial"
            ? "Longest observed streak"
            : "Longest streak",
          streak,
          "days"
        ),
        ...measure("Consistency", consistency, "%"),
        ...measure("Longest streak dates", Number(streak) > 0 ? metric("longest-streak-span") : null),
      ],
      {
        stones,
        litFrom: Math.floor((bestStart / sample) * stones),
        litTo: Math.ceil(((bestStart + bestLength) / sample) * stones),
      },
      recap.coverage
    )
  }

  if (hasMeasuredActivity && calendar.some(({ y }) => y !== null)) {
    const peak = overview?.mostActiveMonth
    const month = peak ? Number(peak.monthKey.slice(5, 7)) : null
    const season =
      month === null ? "spring" : SEASONS[Math.floor(((month + 9) % 12) / 3)]
    add(
      "seasons",
      "Your year in little bits.",
      measure(
        recap.coverage === "partial"
          ? "Most active observed month"
          : "Most active month",
        peak?.label ?? metric("busiest-month")
      ),
      { calendar: true, season },
      recap.coverage
    )
  }

  if (Number(prs) > 0 || Number(merges) > 0) {
    add(
      "bridge",
      "You brought ideas together.",
      [
        ...measure("Pull requests opened", prs),
        ...measure("Pull requests merged in the year", merges),
        ...measure("Year-opened PRs merged by cutoff", rate, "%"),
      ],
      {
        bridge: Math.min(
          14,
          4 + Math.round(Math.log2(1 + Math.max(Number(prs), merges ?? 0)) * 2)
        ),
      },
      prCoverage,
      pullRequests?.coverage.explanation
    )
  }

  if (
    [opened, closed, personallyClosed, reviews].some(
      (count) => Number(count) > 0
    )
  ) {
    add(
      "village",
      "Little improvements make a big difference.",
      [
        ...measure("Issues opened", opened),
        ...measure("Authored issues closed", closed),
        ...measure("Issues personally closed", personallyClosed),
        ...measure("Pull request reviews", reviews),
      ],
      {
        village: true,
        repairs: Math.min(4, Math.max(closed ?? 0, personallyClosed ?? 0)),
      },
      issueCoverage,
      [issues?.coverage.explanation, collaboration?.coverage.explanation]
        .filter(Boolean)
        .join(" ")
    )
  }

  if (repositories && ranked.length) {
    add(
      "projects",
      "Of all the worlds you built, one felt like home.",
      ranked.map((repo) => ({
        label: repo.nameWithOwner,
        value: repo.totalMeasuredContributions,
        unit: "measured contributions",
      })),
      {
        repositories: scaleCounts(
          ranked.map((repo) => repo.totalMeasuredContributions),
          18
        ),
      },
      repositories.coverage.status,
      repositories.rankingDefinition
    )
  }

  if (clock?.mostActiveWeekday) {
    add(
      "rhythm",
      "Everyone has a rhythm. You found yours.",
      [
        {
          label: "Most active commit weekday",
          value: clock.mostActiveWeekday.weekday,
        },
        ...clock.weekdayDistribution.map((day) => ({
          label: day.weekday,
          value: day.count,
          unit: "commits",
        })),
      ],
      {
        weekdays: scaleCounts(
          clock.weekdayDistribution.map((day) => day.count),
          12
        ),
        peakWeekday: clock.mostActiveWeekday.weekdayIndex,
      },
      clock.coverage.status,
      `${clock.coverage.explanation} ${timezone}.`
    )
  }

  if (clock?.mostActiveHour) {
    const hour = clock.mostActiveHour.hour
    add(
      "clock",
      "The landscape takes on the light of your most active commit hour.",
      [
        {
          label: "Peak commit hour",
          value: `${formatHour12(hour)} ${timezone}`,
        },
        {
          label: "Accessible commits at this hour",
          value: clock.mostActiveHour.count,
        },
      ],
      { clockHour: hour, sky: skyForHour(hour) },
      clock.coverage.status,
      clock.coverage.explanation
    )
  }

  if (
    personality &&
    personality.coverage !== "unavailable" &&
    (hasMeasuredActivity || manifest.scenes.length > 1)
  ) {
    add(
      "badge",
      personality.factualSummary,
      [{ label: "Developer personality", value: personality.label }],
      {
        badge: personality.id,
      },
      personality.coverage,
      personality.rule
    )
  }

  const summaryFacts: StoryFact[] = [
    ...measure("Contributions", calendarAvailable ? annual : null),
    ...measure("Commits", calendarAvailable ? commits : null),
    ...measure("Active days", calendarAvailable ? active : null),
    ...measure(
      recap.coverage === "partial"
        ? "Longest observed streak"
        : "Longest streak",
      calendarAvailable ? streak : null,
      "days"
    ),
    ...measure("Consistency", calendarAvailable ? consistency : null, "%"),
    ...measure(
      recap.coverage === "partial"
        ? "Most active observed month"
        : "Most active month",
      hasMeasuredActivity ? peakMonth : null
    ),
    ...measure("Pull requests opened", prs),
    ...measure("Pull requests merged in the year", merges),
    ...measure("Year-opened PRs merged by cutoff", rate, "%"),
    ...measure("Pull request reviews", reviews),
    ...measure("Issues opened", opened),
    ...measure("Authored issues closed", closed),
    ...measure("Top measured public project", ranked[0]?.nameWithOwner),
    ...measure("Most active commit weekday", clock?.mostActiveWeekday?.weekday),
    ...measure(
      "Peak accessible commit hour",
      clock?.mostActiveHour
        ? `${formatHour12(clock.mostActiveHour.hour)} ${timezone}`
        : null
    ),
    ...measure(
      "Developer personality",
      world.badge ? personality?.label : null
    ),
  ]
  const finaleDisclosure =
    scope === "owner-aggregate"
      ? "Includes owner-authorized private activity totals."
      : undefined

  add(
    "finale",
    hasMeasuredActivity || manifest.scenes.length > 1
      ? "You built something bigger, bit by bit."
      : recap.coverage === "complete" && annual === 0
        ? "GitHub reported no visible contributions for this period."
        : overview?.coverage.explanation ||
          "GitHub activity could not be established for this period.",
    summaryFacts,
    {},
    recap.coverage,
    finaleDisclosure
  )
  add(
    "departure",
    "Your story isn't over. See you next year.",
    summaryFacts,
    {
      sky: world.sky === "night" ? "night" : "sunset",
    },
    recap.coverage,
    finaleDisclosure
  )

  return manifest
}
