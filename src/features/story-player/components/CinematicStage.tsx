"use client"

import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  Activity,
  Award,
  BarChart3,
  CalendarDays,
  Clock,
  Flame,
  FolderGit2,
  Pause,
  GitPullRequest,
  Play,
  Sparkles,
  Sprout,
  Wrench,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CinematicLandscape } from "@/components/ui/cinematic-landscape"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
import { Progress } from "@/components/ui/progress"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { TRUSTED_AVATAR_HOSTS } from "@/config/app"
import {
  buildCanonicalSummaryPath,
  ShareExportActions,
} from "@/features/sharing"
import {
  filterActionableWarnings,
  resolveCoverageLabel,
} from "@/features/story-player/lib/format-recap"
import {
  buildSummaryDeck,
  formatCompactStoryValue,
  formatStoryFactValue,
  SCENE_META,
  splitSceneFacts,
  type SceneAccentTone,
} from "@/features/story-player/lib/scene-presentation"
import {
  SKY_PHASES,
  skyForHour,
  worldAtFrame,
  type CinematicSceneId,
  type SkyPhase,
  type StoryFact,
  type StoryManifest,
} from "@/features/story-player/lib/story-manifest"
import type { StoryPlayerController } from "@/features/story-player/hooks/use-story-player"
import type { Recap } from "@/features/wrapped"
import {
  formatHour12,
  formatLocalDateTimeAmPm,
  formatLocalTimeAmPm,
  getBrowserLocalTimezone,
  rebucketTimestampsByTimezone,
} from "@/lib/timezone"

const skyHours = {
  morning: 6,
  day: 12,
  sunset: 18,
  night: 22,
} satisfies Record<SkyPhase, number>

const sceneIcons = {
  arrival: Sparkles,
  garden: Sprout,
  trail: Flame,
  seasons: CalendarDays,
  bridge: GitPullRequest,
  village: Wrench,
  projects: FolderGit2,
  rhythm: Activity,
  clock: Clock,
  badge: Award,
  finale: BarChart3,
  departure: Sparkles,
} satisfies Record<CinematicSceneId, typeof Sparkles>

const toneChipClasses: Record<SceneAccentTone, string> = {
  coral: "bg-accent text-accent-foreground border-border",
  success: "bg-status-success-bg text-status-success-foreground border-border",
  info: "bg-status-info-bg text-status-info-foreground border-border",
  warning: "bg-status-warning-bg text-status-warning-foreground border-border",
  primary: "bg-primary/12 text-primary border-primary/25",
}

const groupIcons = {
  pace: Flame,
  collaboration: GitPullRequest,
  craft: FolderGit2,
  other: Sparkles,
} as const

const emptySubscribe = () => () => {}
const subscribeHalfMinute = (callback: () => void) => {
  const timer = window.setInterval(callback, 30_000)
  return () => window.clearInterval(timer)
}

function trustedAvatar(url?: string) {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    if (
      parsed.protocol === "https:" &&
      TRUSTED_AVATAR_HOSTS.some((host) => host === parsed.hostname)
    )
      return url
  } catch {
    return undefined
  }
}

export function CinematicStage({
  manifest,
  controller,
  recap,
  appBaseUrl,
}: {
  manifest: StoryManifest
  controller: StoryPlayerController
  recap: Recap
  appBaseUrl?: string
}) {
  const active = manifest.scenes[controller.activeIndex]
  const [preview, setPreview] = useState<{
    scene: number
    sky: SkyPhase
  } | null>(null)
  const [showCalendar, setShowCalendar] = useState(false)
  const calendarId = useId()
  const arrivalHeading = useRef<HTMLHeadingElement>(null)
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const timeBucket = useSyncExternalStore(
    subscribeHalfMinute,
    () => Math.floor(Date.now() / 30_000),
    () => 0
  )
  const localTimezone = isClient ? getBrowserLocalTimezone() : null
  const systemTimeLabel =
    localTimezone && timeBucket > 0
      ? formatLocalTimeAmPm(new Date(timeBucket * 30_000), localTimezone)
      : null

  const authoredTimestamps = recap.insights?.commitTime?.authoredTimestamps
  const localRhythm = useMemo(() => {
    if (
      !localTimezone ||
      !authoredTimestamps?.length ||
      localTimezone === manifest.timezone
    ) {
      return null
    }
    return rebucketTimestampsByTimezone(authoredTimestamps, localTimezone)
  }, [authoredTimestamps, localTimezone, manifest.timezone])

  const localizedManifest = useMemo<StoryManifest>(() => {
    if (!localRhythm) {
      return manifest
    }
    const peak = Math.max(
      1,
      ...localRhythm.weekdayDistribution.map((day) => day.count)
    )
    const scaledWeekdays = localRhythm.weekdayDistribution.map((day) =>
      day.count > 0 ? Math.max(1, Math.round((day.count / peak) * 12)) : 0
    )
    const peakHour = localRhythm.mostActiveHour?.hour ?? null
    const peakHourText = localRhythm.mostActiveHour
      ? `${formatHour12(localRhythm.mostActiveHour.hour)} ${localRhythm.timezone}`
      : null
    const peakWeekdayText = localRhythm.mostActiveWeekday?.weekday ?? null
    const localizedSky = peakHour !== null ? skyForHour(peakHour) : null

    const remapFacts = (sceneId: CinematicSceneId, facts: StoryFact[]): StoryFact[] => {
      if (sceneId === "rhythm" && localRhythm.mostActiveWeekday) {
        return [
          { label: "Most active commit weekday", value: localRhythm.mostActiveWeekday.weekday },
          ...localRhythm.weekdayDistribution.map((day) => ({
            label: day.weekday,
            value: day.count,
            unit: "commits",
          })),
        ]
      }
      if (sceneId === "clock" && localRhythm.mostActiveHour) {
        return [
          {
            label: "Peak commit hour",
            value: `${formatHour12(localRhythm.mostActiveHour.hour)} ${localRhythm.timezone}`,
          },
          {
            label: "Accessible commits at this hour",
            value: localRhythm.mostActiveHour.count,
          },
        ]
      }
      if (sceneId === "finale" || sceneId === "departure") {
        return facts.map((fact) => {
          if (fact.label === "Most active commit weekday" && peakWeekdayText) {
            return { ...fact, value: peakWeekdayText }
          }
          if (fact.label === "Peak accessible commit hour" && peakHourText) {
            return { ...fact, value: peakHourText }
          }
          return fact
        })
      }
      return facts
    }

    let seenClock = false
    return {
      ...manifest,
      timezone: localRhythm.timezone,
      scenes: manifest.scenes.map((scene) => {
        if (scene.id === "clock") {
          seenClock = true
        }
        const shouldUseLocalizedSky =
          localizedSky !== null &&
          (scene.id === "clock" ||
            (seenClock && (scene.id === "badge" || scene.id === "finale")))
        const departureSky =
          scene.id === "departure" && localizedSky
            ? localizedSky === "night"
              ? "night"
              : "sunset"
            : scene.world.sky

        return {
          ...scene,
          facts: remapFacts(scene.id, scene.facts),
          world: {
            ...scene.world,
            weekdays:
              localRhythm.weekdayDistribution.length > 0
                ? scaledWeekdays
                : scene.world.weekdays,
            peakWeekday:
              localRhythm.mostActiveWeekday?.weekdayIndex ??
              scene.world.peakWeekday,
            clockHour: peakHour ?? scene.world.clockHour,
            sky: shouldUseLocalizedSky ? localizedSky : departureSky,
          },
        }
      }),
    }
  }, [localRhythm, manifest])
  const activeTimezone = localizedManifest.timezone

  const skyPreview =
    active.id === "clock" &&
    preview?.scene === controller.activeIndex &&
    controller.isManualPause
      ? preview.sky
      : null
  const progress =
    controller.hasPlayback && !controller.isReducedMotion
      ? controller.sceneProgress
      : 1
  const frame =
    active.startFrame + Math.round(progress * (active.durationFrames - 1))
  const { scene, previous, world } = worldAtFrame(localizedManifest, frame)
  const sky = skyPreview
    ? { ...world, sky: skyPreview, clockHour: skyHours[skyPreview] }
    : world
  const date = recap.period.asOf.slice(0, 10)
  const formattedLocalAsOf = localTimezone
    ? `${formatLocalDateTimeAmPm(recap.period.asOf, localTimezone)} (${localTimezone})`
    : `Through ${date} (UTC)`

  const avatarSrc = trustedAvatar(recap.profile.avatarUrl)
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const sceneMeta = SCENE_META[scene.id]
  const SceneIcon = sceneIcons[scene.id]
  const { hero, secondary } = splitSceneFacts(scene)
  const isSummaryScene = scene.id === "finale" || scene.id === "departure"
  const summaryDeck = isSummaryScene ? buildSummaryDeck(scene.facts) : null
  const finished = controller.isLast && controller.sceneProgress >= 1
  const playbackLabel = controller.isPlaying ? "Pause story" : finished ? "Replay story" : "Play story"

  return (
    <Stack gap="sm">
      <Surface className="relative overflow-hidden rounded-2xl border border-border shadow-tactile-sm">
        <CinematicLandscape
          world={sky}
          sceneId={scene.id}
          previousId={previous?.id}
          progress={progress}
          seed={localizedManifest.seed}
          calendar={localizedManifest.calendar}
          frame={frame}
          fps={localizedManifest.fps}
          animationTimeSeconds={frame / localizedManifest.fps}
          targetWorld={scene.world}
          reducedMotion={controller.isReducedMotion}
          skyPreview={skyPreview !== null}
          displayName={recap.profile.displayName}
          username={recap.profile.username}
          year={localizedManifest.year}
          facts={scene.facts}
          timezone={activeTimezone}
        />
        <Button
          type="button"
          size="icon-lg"
          variant="secondary"
          className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-card text-primary shadow-tactile"
          aria-label={playbackLabel}
          title={playbackLabel}
          onClick={finished ? controller.start : controller.togglePlayPause}
        >
          {controller.isPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </Button>
      </Surface>

      <Surface variant="card" padding="md">
        <Stack gap="sm">
          {/* Persistent chapter + developer identity ribbon across all scenes */}
          <Flex justify="between" align="center" gap="xs" wrap="wrap">
            <Badge
              variant="outline"
              className={`rounded-full font-mono text-[11px] font-semibold tracking-wider uppercase ${toneChipClasses[sceneMeta.accent]}`}
            >
              <SceneIcon className="size-3.5" aria-hidden="true" />
              {sceneMeta.chapter}
            </Badge>
            <Flex gap="xs" align="center" className="min-w-0">
              <Text size="xs" weight="semibold" className="truncate">
                {recap.profile.displayName}
              </Text>
              <Text
                as="span"
                size="xs"
                font="mono"
                tone="muted"
                className="truncate"
              >
                @{recap.profile.username} · {manifest.year}
              </Text>
            </Flex>
          </Flex>

          {scene.id === "arrival" ? (
            <>
              <Flex gap="sm" align="center">
                <Avatar className="size-12 rounded-xl border border-border shadow-tactile-sm sm:size-14">
                  <AvatarImage src={avatarSrc} alt="" />
                  <AvatarFallback className="rounded-xl bg-primary font-bold text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <Stack gap="none" className="min-w-0">
                  <Heading
                    ref={arrivalHeading}
                    tabIndex={-1}
                    level={2}
                    size="h3"
                    className="wrap-anywhere"
                  >
                    {recap.profile.displayName}
                  </Heading>
                  <AppLink
                    href={recap.profile.profileUrl}
                    external
                    className="font-mono text-xs wrap-anywhere whitespace-normal"
                  >
                    @{recap.profile.username}
                  </AppLink>
                </Stack>
              </Flex>
              <Text
                font="story"
                size="base"
                className="italic leading-relaxed text-foreground sm:text-lg"
              >
                {scene.narration}
              </Text>
              {scene.facts.length > 0 && (
                <Surface className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {scene.facts.map((fact) => (
                    <Surface
                      key={fact.label}
                      variant="muted"
                      padding="sm"
                      className="rounded-xl shadow-tactile-sm"
                    >
                      <Stack gap="none" className="min-w-0">
                        <Text
                          font="mono"
                          size="xs"
                          tone="muted"
                          weight="semibold"
                          className="truncate uppercase tracking-wider"
                        >
                          {fact.label}
                        </Text>
                        <Text
                          font="heading"
                          size="lg"
                          weight="bold"
                          tone="primary"
                          tabular
                          className="truncate leading-tight"
                        >
                          {formatStoryFactValue(fact)}
                        </Text>
                      </Stack>
                    </Surface>
                  ))}
                </Surface>
              )}
              <Text size="xs" tone="muted">
                {resolveCoverageLabel(
                  localizedManifest.coverage,
                  recap.period.isYearToDate
                )}{" "}
                · {formattedLocalAsOf}
                {systemTimeLabel ? ` · System time ${systemTimeLabel}` : ""}
                {localizedManifest.scope === "owner-aggregate"
                  ? " · Includes authorized private totals"
                  : ""}
              </Text>
              {filterActionableWarnings(recap.warnings).length > 0 && (
                <Alert>
                  <AlertTitle>Data coverage</AlertTitle>
                  <AlertDescription>
                    {filterActionableWarnings(recap.warnings)[0]}
                  </AlertDescription>
                </Alert>
              )}
              {!controller.hasStarted && (
                <Button
                  type="button"
                  className="self-start rounded-full"
                  onClick={() => {
                    controller.start()
                    arrivalHeading.current?.focus()
                  }}
                >
                  <Play aria-hidden="true" />
                  Start Story
                </Button>
              )}
            </>
          ) : isSummaryScene && summaryDeck ? (
            <>
              <Stack gap="xs">
                <Heading level={2} size="h3">
                  {scene.title}
                </Heading>
                <Text
                  font="story"
                  size="base"
                  className="italic leading-relaxed text-foreground"
                >
                  {scene.narration}
                </Text>
              </Stack>

              {/* Integrated Annual Summary Banner combining Identity + Headline Output + Personality */}
              <Surface
                variant="secondary"
                padding="md"
                className="rounded-2xl border border-border bg-secondary/75 shadow-tactile-sm"
              >
                <Flex
                  justify="between"
                  align="center"
                  gap="sm"
                  wrap="wrap"
                >
                  <Flex gap="sm" align="center" className="min-w-0">
                    <Avatar className="size-11 shrink-0 rounded-xl border border-border shadow-tactile-sm">
                      {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
                      <AvatarFallback className="rounded-xl bg-primary text-sm font-bold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <Stack gap="none" className="min-w-0">
                      <Text
                        font="mono"
                        size="xs"
                        tone="primary"
                        weight="semibold"
                        className="uppercase tracking-wider"
                      >
                        {manifest.year} Year in Review
                      </Text>
                      <Text weight="bold" className="truncate">
                        {recap.profile.displayName}
                      </Text>
                      <Text
                        size="xs"
                        font="mono"
                        tone="muted"
                        className="truncate"
                      >
                        @{recap.profile.username} · {activeTimezone}
                      </Text>
                    </Stack>
                  </Flex>

                  <Flex gap="sm" align="center" wrap="wrap">
                    {summaryDeck.personality && (
                      <Badge
                        variant="outline"
                        className="rounded-xl border-primary/30 bg-card px-2.5 py-1 font-pixel text-xs text-primary shadow-tactile-sm"
                      >
                        <Award className="size-3.5" aria-hidden="true" />
                        {summaryDeck.personality.value}
                      </Badge>
                    )}
                    {summaryDeck.headline && (
                      <Surface
                        variant="card"
                        padding="xs"
                        className="rounded-xl bg-card px-3 py-1.5 text-right shadow-tactile-sm"
                      >
                        <Stack gap="none">
                          <Text
                            font="mono"
                            size="xs"
                            tone="muted"
                            weight="semibold"
                            className="uppercase tracking-wider leading-none"
                          >
                            {summaryDeck.headline.label}
                          </Text>
                          <Text
                            font="heading"
                            size="xl"
                            weight="bold"
                            tone="primary"
                            tabular
                            className="leading-tight"
                          >
                            {formatStoryFactValue(summaryDeck.headline)}
                          </Text>
                        </Stack>
                      </Surface>
                    )}
                  </Flex>
                </Flex>
              </Surface>

              {/* Cohesive integrated summary domain cards */}
              {summaryDeck.groups.length > 0 && (
                <Surface
                  className={
                    summaryDeck.groups.length === 1
                      ? "grid grid-cols-1 gap-3"
                      : summaryDeck.groups.length === 2
                        ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                        : "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  }
                >
                  {summaryDeck.groups.map((group) => {
                    const GroupIcon = groupIcons[group.id]
                    return (
                      <Surface
                        key={group.id}
                        variant="card"
                        padding="sm"
                        className="rounded-2xl border border-border bg-muted/40 shadow-tactile-sm"
                      >
                        <Stack gap="xs">
                          <Flex gap="xs" align="center">
                            <Surface
                              padding="xs"
                              className={`shrink-0 rounded-lg border ${toneChipClasses[group.tone]}`}
                            >
                              <GroupIcon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Surface>
                            <Text
                              font="mono"
                              size="xs"
                              weight="semibold"
                              className="uppercase tracking-wider text-foreground"
                            >
                              {group.title}
                            </Text>
                          </Flex>
                          <Stack gap="xs">
                            {group.items.map((item) => (
                              <Flex
                                key={item.label}
                                justify="between"
                                align="baseline"
                                gap="sm"
                                className="border-t border-border/60 pt-1.5 first:border-t-0 first:pt-0"
                              >
                                <Text
                                  size="xs"
                                  tone="muted"
                                  className="min-w-0 truncate"
                                >
                                  {item.label}
                                </Text>
                                <Text
                                  as="span"
                                  font={item.mono ? "mono" : "heading"}
                                  size={item.mono ? "xs" : "sm"}
                                  weight="bold"
                                  tabular
                                  className="max-w-[60%] shrink-0 truncate text-right text-foreground"
                                >
                                  {item.value}
                                </Text>
                              </Flex>
                            ))}
                          </Stack>
                        </Stack>
                      </Surface>
                    )
                  })}
                </Surface>
              )}

              {(scene.coverage === "partial" || scene.disclosure) && (
                <Flex gap="sm" wrap="wrap">
                  {scene.coverage === "partial" && (
                    <Badge variant="outline">Partial coverage</Badge>
                  )}
                  {scene.disclosure && (
                    <Text size="xs" tone="muted">
                      {scene.disclosure}
                    </Text>
                  )}
                </Flex>
              )}
            </>
          ) : (
            <>
              <Stack gap="xs">
                <Heading level={2} size="h3">
                  {scene.title}
                </Heading>
                <Text
                  font="story"
                  size="base"
                  className="italic leading-relaxed text-foreground"
                >
                  {scene.narration}
                </Text>
              </Stack>

              {hero && (
                <Surface
                  variant="secondary"
                  padding="sm"
                  className="rounded-2xl border border-border bg-muted/45 shadow-tactile-sm"
                >
                  <Flex justify="between" align="center" gap="sm" wrap="wrap">
                    <Flex gap="sm" align="center" className="min-w-0">
                      <Surface
                        padding="xs"
                        className={`shrink-0 rounded-xl border ${toneChipClasses[sceneMeta.accent]}`}
                      >
                        <SceneIcon className="size-4" aria-hidden="true" />
                      </Surface>
                      <Stack gap="none" className="min-w-0">
                        <Text
                          font="mono"
                          size="xs"
                          tone="muted"
                          weight="semibold"
                          className="truncate uppercase tracking-wider"
                        >
                          {hero.label}
                        </Text>
                        <Text
                          font={scene.id === "projects" ? "mono" : "heading"}
                          size="xl"
                          weight="bold"
                          tone="primary"
                          tabular
                          className="wrap-anywhere leading-tight sm:text-2xl"
                        >
                          {formatCompactStoryValue(hero)}
                        </Text>
                      </Stack>
                    </Flex>
                    {hero.unit && hero.unit !== "%" && (
                      <Badge
                        variant="outline"
                        className="rounded-full bg-card font-pixel text-xs"
                      >
                        {hero.unit}
                      </Badge>
                    )}
                  </Flex>
                </Surface>
              )}

              {scene.id === "projects" && scene.facts.length > 0 && (
                <Surface
                  variant="card"
                  padding="sm"
                  className="rounded-2xl border border-border bg-card shadow-tactile-sm"
                >
                  <Stack gap="xs">
                    {(() => {
                      const peak = Math.max(
                        1,
                        ...scene.facts.map((item) =>
                          typeof item.value === "number" ? item.value : 0
                        )
                      )
                      return scene.facts.map((fact) => {
                        const count =
                          typeof fact.value === "number" ? fact.value : 0
                        return (
                          <Stack key={fact.label} gap="none">
                            <Flex
                              justify="between"
                              align="baseline"
                              gap="sm"
                            >
                              <Text
                                size="xs"
                                font="mono"
                                weight="semibold"
                                className="min-w-0 truncate"
                              >
                                {fact.label}
                              </Text>
                              <Text
                                size="xs"
                                font="heading"
                                weight="bold"
                                tabular
                                className="shrink-0 text-primary"
                              >
                                {formatStoryFactValue(fact)}
                              </Text>
                            </Flex>
                            <Progress
                              value={Math.round((count / peak) * 100)}
                              aria-hidden="true"
                            />
                          </Stack>
                        )
                      })
                    })()}
                  </Stack>
                </Surface>
              )}

              {scene.id === "rhythm" && secondary.length > 0 && (
                <Surface className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {secondary.map((fact) => {
                    const isPeak = String(hero?.value) === fact.label
                    return (
                      <Surface
                        key={fact.label}
                        variant={isPeak ? "secondary" : "muted"}
                        padding="xs"
                        className={`rounded-xl text-center shadow-tactile-sm ${
                          isPeak ? "border-primary/40" : ""
                        }`}
                      >
                        <Stack gap="none">
                          <Text
                            font="mono"
                            size="xs"
                            weight="semibold"
                            tone={isPeak ? "primary" : "muted"}
                            className="truncate uppercase tracking-wider"
                          >
                            {fact.label.slice(0, 3)}
                          </Text>
                          <Text
                            font="heading"
                            size="sm"
                            weight="bold"
                            tabular
                          >
                            {formatCompactStoryValue(fact)}
                          </Text>
                        </Stack>
                      </Surface>
                    )
                  })}
                </Surface>
              )}

              {scene.id !== "projects" &&
                scene.id !== "rhythm" &&
                secondary.length > 0 && (
                  <Surface className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {secondary.map((fact) => (
                      <Surface
                        key={fact.label}
                        variant="muted"
                        padding="sm"
                        className="rounded-xl shadow-tactile-sm"
                      >
                        <Stack gap="none" className="min-w-0">
                          <Text
                            size="xs"
                            tone="muted"
                            className="wrap-anywhere"
                          >
                            {fact.label}
                          </Text>
                          <Text
                            font="heading"
                            weight="bold"
                            tabular
                            className="wrap-anywhere text-foreground"
                          >
                            {formatStoryFactValue(fact)}
                          </Text>
                        </Stack>
                      </Surface>
                    ))}
                  </Surface>
                )}

              {(scene.coverage === "partial" || scene.disclosure) && (
                <Flex gap="sm" wrap="wrap">
                  {scene.coverage === "partial" && (
                    <Badge variant="outline">Partial coverage</Badge>
                  )}
                  {scene.disclosure && (
                    <Text size="xs" tone="muted">
                      {scene.disclosure}
                    </Text>
                  )}
                </Flex>
              )}
            </>
          )}

          {scene.id === "seasons" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start rounded-full"
                aria-expanded={showCalendar}
                aria-controls={calendarId}
                onClick={() => {
                  controller.pause()
                  setShowCalendar((visible) => !visible)
                }}
              >
                {showCalendar
                  ? "Hide contribution calendar"
                  : "View contribution calendar"}
              </Button>
              <Surface id={calendarId} hidden={!showCalendar}>
                {showCalendar && (
                  <Heatmap
                    points={manifest.calendar}
                    label="Annual contribution calendar"
                    summaryText={`UTC contribution activity through ${date}.`}
                  />
                )}
              </Surface>
            </>
          )}

          {scene.id === "clock" && (
            <Stack gap="xs">
              <Text size="xs" tone="muted">
                {skyPreview
                  ? `Sky preview: ${skyPreview}`
                  : "Preview the environment at a different time of day."}
              </Text>
              <Flex
                gap="xs"
                wrap="wrap"
                role="group"
                aria-label="Preview time of day"
              >
                {SKY_PHASES.map((phase) => (
                  <Button
                    key={phase}
                    type="button"
                    variant={skyPreview === phase ? "secondary" : "outline"}
                    size="sm"
                    aria-pressed={skyPreview === phase}
                    onClick={() => {
                      controller.pause()
                      setPreview(
                        skyPreview === phase
                          ? null
                          : { scene: controller.activeIndex, sky: phase }
                      )
                    }}
                  >
                    {phase[0].toUpperCase() + phase.slice(1)}
                  </Button>
                ))}
              </Flex>
            </Stack>
          )}

          {(scene.id === "finale" || scene.id === "departure") && (
            <Flex gap="sm" wrap="wrap">
              <AppLink
                href={buildCanonicalSummaryPath(
                  recap.platform,
                  recap.profile.username.toLowerCase(),
                  recap.period.year
                )}
                variant="secondary"
              >
                <BarChart3 aria-hidden="true" className="size-4" />
                Full Summary
              </AppLink>
              {scene.id === "departure" && (
                <AppLink href={`/${recap.platform}`} variant="ghost">
                  Another Year
                </AppLink>
              )}
            </Flex>
          )}
          {scene.id === "departure" && (
            <ShareExportActions
              platform={recap.platform}
              username={recap.profile.username}
              displayName={recap.profile.displayName}
              year={recap.period.year}
              isYearToDate={recap.period.isYearToDate}
              appBaseUrl={appBaseUrl}
              recap={recap}
              onVideoExportStart={controller.pause}
              compact
            />
          )}
        </Stack>
      </Surface>
    </Stack>
  )
}
