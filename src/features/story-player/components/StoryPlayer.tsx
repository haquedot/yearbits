"use client"

import * as React from "react"
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import {
  BrandLogo,
  HeroSceneMedia,
  ModalBackgroundMedia,
} from "@/components/ui/media"
import { SceneTransition } from "@/components/ui/motion-box"
import { Progress } from "@/components/ui/progress"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { SceneRenderer } from "@/features/story-player/components/SceneRenderer"
import { StoryAudioControls } from "@/features/audio/StoryAudioControls"
import { CinematicStage } from "@/features/story-player/components/CinematicStage"
import { useStoryPlayer } from "@/features/story-player/hooks/use-story-player"
import type { StoryManifest } from "@/features/story-player/lib/story-manifest"
import type { Recap } from "@/features/wrapped"

export interface StoryPlayerProps {
  recap: Recap
  isDemo?: boolean
  exitHref?: string
  appBaseUrl?: string
  manifest?: StoryManifest
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tagName = target.tagName
  return (
    target.isContentEditable ||
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT"
  )
}

function isInteractiveControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tagName = target.tagName
  return (
    tagName === "BUTTON" ||
    tagName === "A" ||
    target.getAttribute("role") === "button" ||
    isEditableElement(target)
  )
}

export function StoryPlayer({
  recap,
  isDemo = false,
  exitHref,
  appBaseUrl,
  manifest,
}: StoryPlayerProps) {
  const [helpOpen, setHelpOpen] = React.useState(false)
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null)
  const scenes = manifest?.scenes ?? recap.scenes
  const sceneDurationsMs = React.useMemo(
    () =>
      manifest?.scenes.map(
        ({ durationFrames }) => (durationFrames * 1000) / manifest.fps
      ),
    [manifest]
  )

  const controller = useStoryPlayer({
    totalScenes: scenes.length,
    sceneDurationsMs,
    playOpeningScene: Boolean(manifest),
    autoplayOnMount: Boolean(manifest),
    externalPause: helpOpen,
    startAtIntro: true,
  })

  const currentScene = scenes[controller.activeIndex] ?? scenes[0]
  const resolvedExitHref = exitHref ?? `/${recap.platform}`

  const { next, prev, togglePlayPause } = controller

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        helpOpen ||
        event.defaultPrevented ||
        isEditableElement(event.target) ||
        (event.target instanceof Element &&
          event.target.closest("[data-slot=heatmap], [data-story-audio], [role=dialog], [role=listbox]"))
      ) {
        return
      }
      if (event.key === "ArrowRight") {
        event.preventDefault()
        next()
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        prev()
      } else if (event.key === " " && !isInteractiveControl(event.target)) {
        event.preventDefault()
        togglePlayPause()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [helpOpen, next, prev, togglePlayPause])

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (
      event.target instanceof Element &&
      event.target.closest("[data-slot=heatmap], [data-story-audio]")
    ) {
      touchStartRef.current = null
      return
    }
    const touch = event.touches[0]
    if (!touch) {
      return
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current
    const touch = event.changedTouches[0]
    touchStartRef.current = null
    if (!start || !touch) {
      return
    }

    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y

    // Only treat horizontal gestures cleanly exceeding vertical travel as scene swipes
    if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
      if (deltaX < 0) {
        controller.next()
      } else {
        controller.prev()
      }
    }
  }

  return (
    <Surface
      className={
        isDemo
          ? "w-full py-2"
          : "relative min-h-svh w-full overflow-hidden py-6 sm:py-10"
      }
    >
      {!isDemo && (
        <HeroSceneMedia className="opacity-30 blur-[2px] dark:opacity-20" />
      )}

      <Container size="lg" className="relative z-10 px-2.5 sm:px-6">
        <Stack gap="md">
          {isDemo && (
            <Alert>
              <AlertTitle>Sample Demo Showcase</AlertTitle>
              <AlertDescription>
                You are viewing illustrative demo data. Enter a GitHub username
                on the landing page to generate a live public recap.
              </AlertDescription>
            </Alert>
          )}

          <Surface
            as="section"
            aria-label={`${recap.profile.username} ${recap.period.year} story player`}
            variant="elevated"
            className="relative mx-auto w-full max-w-[970px] overflow-hidden rounded-[24px] sm:rounded-[28px]"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Full-modal living artwork background matching Yearbits result & loading modals */}
            <ModalBackgroundMedia priority />

            <Surface className="relative z-10 p-3.5 pb-10 sm:p-8 sm:pb-10">
              <Stack gap="md">
                {/* Top centered brand bar + controls */}
                <Flex justify="between" align="center" gap="sm">
                  <Flex gap="xs" align="center" className="min-w-16">
                    {isDemo && <Badge variant="secondary">Demo</Badge>}
                  </Flex>

                  <Flex gap="xs">
                    <AppLink href={"/"} className="hover:underline-none flex">
                      <BrandLogo size={24} priority />
                      <Text
                        as="span"
                        size="lg"
                        weight="bold"
                        className="hover:underline-none font-heading"
                      >
                        yearbits.
                      </Text>
                    </AppLink>
                  </Flex>

                  <Flex gap="xs" align="center">
                    <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
                      <DialogTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="rounded-full"
                            aria-label="Story controls and keyboard help"
                          />
                        }
                      >
                        <HelpCircle className="size-4" aria-hidden="true" />
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Story Controls &amp; Scope</DialogTitle>
                          <DialogDescription>
                            Use keyboard arrows, Spacebar, horizontal swipes, or
                            the scene controls below. Playback pauses
                            automatically while this dialog is open or your tab
                            is inactive.
                          </DialogDescription>
                        </DialogHeader>
                        <Stack gap="xs">
                          <Text size="xs">
                            <Text as="kbd" size="xs" weight="semibold">
                              →
                            </Text>{" "}
                            Next scene ·{" "}
                            <Text as="kbd" size="xs" weight="semibold">
                              ←
                            </Text>{" "}
                            Previous scene ·{" "}
                            <Text as="kbd" size="xs" weight="semibold">
                              Space
                            </Text>{" "}
                            Pause / Play
                          </Text>
                          <Text size="xs" tone="muted">
                            {manifest
                              ? `Calendar activity uses UTC dates through ${recap.period.asOf.slice(0, 10)}. Commit habits use accessible history in ${manifest.timezone}.`
                              : `Calendar dates use UTC through ${recap.period.asOf.slice(0, 10)}.`}
                          </Text>
                        </Stack>
                      </DialogContent>
                    </Dialog>

                    {!isDemo && (
                      <AppLink
                        href={resolvedExitHref}
                        variant="outline"
                        size="sm"
                        className="size-8 rounded-full p-0"
                        aria-label="Exit story and return to lookup form"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </AppLink>
                    )}
                  </Flex>
                </Flex>

                {manifest && (
                  <Heading level={1} size="h2" className="text-center">
                    {manifest.year} on GitHub
                  </Heading>
                )}

                {/* Segmented story progress strip + transport status */}
                <Surface
                  variant="card"
                  padding="sm"
                  className="mx-auto w-full max-w-2xl rounded-2xl bg-card/85 shadow-tactile-sm"
                >
                  <Stack gap="xs">
                    <Flex
                      gap="xs"
                      align="center"
                      role="group"
                      aria-label="Story scenes progress"
                      className={manifest ? "grid grid-cols-6 sm:flex" : undefined}
                    >
                      {scenes.map((scene, index) => {
                        const isCompleted = index < controller.activeIndex
                        const isCurrent = index === controller.activeIndex
                        const segmentPercent = isCompleted
                          ? 100
                          : isCurrent
                            ? controller.isPlaying
                              ? Math.round(controller.sceneProgress * 100)
                              : 100
                            : 0

                        return (
                          <Button
                            key={scene.id}
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => controller.goTo(index)}
                            aria-label={`Scene ${index + 1} of ${scenes.length}: ${scene.title}`}
                            aria-current={isCurrent ? "step" : undefined}
                            className={manifest
                              ? "h-7 min-w-6 flex-1 px-0 hover:bg-transparent"
                              : "h-6 flex-1 px-0 hover:bg-transparent"}
                          >
                            <Progress
                              value={segmentPercent}
                              className="w-full"
                              aria-hidden="true"
                            />
                          </Button>
                        )
                      })}
                    </Flex>

                    <Flex justify="between" align="center" gap="sm" wrap="wrap">
                      <Text
                        size="xs"
                        weight="semibold"
                        tone="muted"
                        role="status"
                        aria-live="polite"
                        tabular
                      >
                        Scene {controller.activeIndex + 1} of {scenes.length} ·{" "}
                        {currentScene.title}
                      </Text>

                      <Flex gap="xs" align="center">
                        {controller.hasStarted &&
                          (!controller.isLast ||
                            (manifest && controller.sceneProgress < 1)) && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={controller.togglePlayPause}
                              aria-label={
                                controller.isPlaying
                                  ? "Pause story autoplay"
                                  : "Play story autoplay"
                              }
                              className="gap-1.5 rounded-full"
                            >
                              {controller.isPlaying ? (
                                <Pause
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Play className="size-3.5" aria-hidden="true" />
                              )}
                              <Text as="span" size="xs" weight="medium">
                                {controller.isPlaying ? "Pause" : "Play"}
                              </Text>
                            </Button>
                          )}

                        {controller.isReducedMotion && (
                          <Badge variant="outline">Reduced motion</Badge>
                        )}
                      </Flex>
                    </Flex>
                  </Stack>
                </Surface>

                {/* Main story stage over living modal canvas */}
                <Surface className="mx-auto min-h-[280px] w-full max-w-2xl py-1 sm:min-h-[380px] sm:py-4">
                  {manifest ? (
                    <Stack gap="sm">
                      <StoryAudioControls manifest={manifest} controller={controller} />
                      <CinematicStage
                        manifest={manifest}
                        controller={controller}
                        recap={recap}
                        appBaseUrl={appBaseUrl}
                      />
                    </Stack>
                  ) : (
                    <SceneTransition sceneKey={currentScene.id}>
                      <SceneRenderer
                        recap={recap}
                        scene={
                          recap.scenes[controller.activeIndex] ??
                          recap.scenes[0]
                        }
                        hasStarted={controller.hasStarted}
                        isDemo={isDemo}
                        appBaseUrl={appBaseUrl}
                        onStart={controller.start}
                        onReplay={controller.replay}
                      />
                    </SceneTransition>
                  )}
                </Surface>

                {/* Persistent accessible footer controls framing bottom wildflowers */}
                <Surface
                  variant="card"
                  padding="sm"
                  className="mx-auto w-full max-w-xl rounded-2xl bg-card/90 shadow-tactile-sm"
                >
                  <Flex justify="between" align="center" gap="sm">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={controller.prev}
                      disabled={controller.isFirst}
                      className="gap-1.5 rounded-full"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                      <Text as="span" size="xs" weight="semibold">
                        Previous
                      </Text>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={controller.replay}
                      aria-label="Replay story from beginning"
                      className="gap-1.5 rounded-full"
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      <Text as="span" size="xs" weight="medium">
                        Replay
                      </Text>
                    </Button>

                    <Button
                      type="button"
                      variant={controller.isLast ? "outline" : "default"}
                      size="sm"
                      onClick={controller.next}
                      disabled={controller.isLast}
                      className="gap-1.5 rounded-full"
                    >
                      <Text
                        as="span"
                        size="xs"
                        weight="semibold"
                        className={
                          controller.isLast
                            ? undefined
                            : "text-primary-foreground"
                        }
                      >
                        Next
                      </Text>
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                  </Flex>
                </Surface>
              </Stack>
            </Surface>
          </Surface>
        </Stack>
      </Container>
    </Surface>
  )
}
