"use client"

import { useId, useRef, useState } from "react"
import {
  Activity,
  Award,
  BarChart3,
  CalendarDays,
  Clock,
  Flame,
  FolderGit2,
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
  worldAtFrame,
  type CinematicSceneId,
  type SkyPhase,
  type StoryManifest,
} from "@/features/story-player/lib/story-manifest"
import type { StoryPlayerController } from "@/features/story-player/hooks/use-story-player"
import type { Recap } from "@/features/wrapped"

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
  const { scene, previous, world } = worldAtFrame(manifest, frame)
  const sky = skyPreview
    ? { ...world, sky: skyPreview, clockHour: skyHours[skyPreview] }
    : world
  const date = recap.period.asOf.slice(0, 10)

  const avatarSrc = trustedAvatar(recap.profile.avatarUrl)
  const initials = recap.profile.username.slice(0, 2).toUpperCase() || "YB"
  const sceneMeta = SCENE_META[scene.id]
  const SceneIcon = sceneIcons[scene.id]
  const { hero, secondary } = splitSceneFacts(scene)
  const isSummaryScene = scene.id === "finale" || scene.id === "departure"
  const summaryDeck = isSummaryScene ? buildSummaryDeck(scene.facts) : null
  const hudStat = isSummaryScene
    ? (summaryDeck?.personality ?? summaryDeck?.headline ?? hero)
    : hero

  return (
    <Stack gap="sm">
      <Surface className="relative overflow-hidden rounded-2xl border border-border shadow-tactile-sm">
        <CinematicLandscape
          world={sky}
          sceneId={scene.id}
          previousId={previous?.id}
          progress={progress}
          seed={manifest.seed}
          calendar={manifest.calendar}
          frame={frame}
          fps={manifest.fps}
          animationTimeSeconds={frame / manifest.fps}
          targetWorld={scene.world}
          reducedMotion={controller.isReducedMotion}
          skyPreview={skyPreview !== null}
        />

        {/* In-scene visual HUD overlay displaying chapter, name, and spotlight stat */}
        <Flex
          aria-hidden="true"
          justify="between"
          align="start"
          gap="xs"
          className="pointer-events-none absolute inset-x-2 top-2 sm:inset-x-3 sm:top-3"
        >
          <Surface
            variant="pill"
            className="flex max-w-[58%] items-center gap-1.5 border-border/90 bg-card/95 px-2 py-0.5 shadow-tactile-sm sm:gap-2 sm:px-2.5 sm:py-1"
          >
            <Avatar className="size-4 shrink-0 sm:size-5">
              {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
              <AvatarFallback className="bg-primary text-[9px] font-bold text-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <Text
              as="span"
              size="xs"
              weight="semibold"
              className="truncate text-[11px] leading-tight sm:text-xs"
            >
              {recap.profile.displayName}
            </Text>
            <Text
              as="span"
              size="xs"
              font="mono"
              tone="muted"
              className="hidden truncate text-[10px] sm:inline"
            >
              @{recap.profile.username} · {manifest.year}
            </Text>
          </Surface>

          {hudStat && (
            <Surface
              variant="card"
              className="max-w-[42%] rounded-xl border-border/90 bg-card/95 px-2 py-1 text-right shadow-tactile-sm sm:px-3 sm:py-1.5"
            >
              <Stack gap="none">
                <Text
                  as="span"
                  font="mono"
                  size="xs"
                  tone="primary"
                  weight="semibold"
                  className="truncate text-[9px] leading-none uppercase tracking-wider sm:text-[10px]"
                >
                  {hudStat.label}
                </Text>
                <Text
                  as="span"
                  font="heading"
                  weight="bold"
                  tabular
                  className="truncate text-xs leading-tight text-foreground sm:text-base"
                >
                  {formatStoryFactValue(hudStat)}
                </Text>
              </Stack>
            </Surface>
          )}
        </Flex>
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
                  manifest.coverage,
                  recap.period.isYearToDate
                )}{" "}
                · Through {date} (UTC)
                {manifest.scope === "owner-aggregate"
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
                        @{recap.profile.username} · {manifest.timezone}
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
              onVideoDialogOpen={controller.pause}
              compact
            />
          )}
        </Stack>
      </Surface>
    </Stack>
  )
}
