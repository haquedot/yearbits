"use client"

import { useId, useRef, useState } from "react"
import { BarChart3, Play } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CinematicLandscape } from "@/components/ui/cinematic-landscape"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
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
  SKY_PHASES,
  worldAtFrame,
  type SkyPhase,
  type StoryManifest,
} from "@/features/story-player/lib/story-manifest"
import type { StoryPlayerController } from "@/features/story-player/hooks/use-story-player"
import type { Recap } from "@/features/wrapped"

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
})
const skyHours = {
  morning: 6,
  day: 12,
  sunset: 18,
  night: 22,
} satisfies Record<SkyPhase, number>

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

  return (
    <Stack gap="sm">
      <Surface className="overflow-hidden rounded-2xl border border-border shadow-tactile-sm">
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
      </Surface>
      <Surface variant="card" padding="md">
        <Stack gap="sm">
          {scene.id === "arrival" ? (
            <>
              <Flex gap="sm" align="center">
                <Avatar>
                  <AvatarImage
                    src={trustedAvatar(recap.profile.avatarUrl)}
                    alt=""
                  />
                  <AvatarFallback>
                    {recap.profile.username.slice(0, 2).toUpperCase()}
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
                    className="wrap-anywhere whitespace-normal"
                  >
                    @{recap.profile.username}
                  </AppLink>
                </Stack>
              </Flex>
              <Text size="sm">{scene.narration}</Text>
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
          ) : (
            <>
              <Heading level={2} size="h3">
                {scene.title}
              </Heading>
              <Text size="sm">{scene.narration}</Text>
              {scene.facts.length > 0 && (
                <Surface className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {scene.facts.map(({ label, value, unit }) => (
                    <Stack key={label} gap="none" className="min-w-0">
                      <Text size="xs" tone="muted" className="wrap-anywhere">
                        {label}
                      </Text>
                      <Text weight="bold" tabular className="wrap-anywhere">
                        {typeof value === "number"
                          ? numberFormat.format(value)
                          : value}
                        {unit === "%" ? "%" : unit ? ` ${unit}` : ""}
                      </Text>
                    </Stack>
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
