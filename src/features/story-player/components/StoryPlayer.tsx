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
import { BrandLogo, ModalBackgroundMedia } from "@/components/ui/media"
import { SceneTransition } from "@/components/ui/motion-box"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { SceneRenderer } from "@/features/story-player/components/SceneRenderer"
import { useStoryPlayer } from "@/features/story-player/hooks/use-story-player"
import type { Recap } from "@/features/wrapped"

export interface StoryPlayerProps {
  recap: Recap
  isDemo?: boolean
  exitHref?: string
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
}: StoryPlayerProps) {
  const [helpOpen, setHelpOpen] = React.useState(false)
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null)

  const controller = useStoryPlayer({
    totalScenes: recap.scenes.length,
    externalPause: helpOpen,
    startAtIntro: true,
  })

  const currentScene = recap.scenes[controller.activeIndex] ?? recap.scenes[0]
  const resolvedExitHref = exitHref ?? `/${recap.platform}`

  const { next, prev, togglePlayPause } = controller

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (helpOpen || isEditableElement(event.target)) {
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
    <Container size="lg" className="py-4 sm:py-8">
      <Stack gap="md">
        {isDemo && (
          <Alert>
            <AlertTitle>Sample Demo Showcase</AlertTitle>
            <AlertDescription>
              You are viewing illustrative demo data. Enter a GitHub username on the landing page to generate a live public recap.
            </AlertDescription>
          </Alert>
        )}

        <Surface
          as="section"
          aria-label={`${recap.profile.username} ${recap.period.year} story player`}
          variant="elevated"
          className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-3xl"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Ambient Yearbits header artwork band inspired by result_modal.png */}
          <Surface className="relative h-24 w-full overflow-hidden border-b border-border/60 sm:h-28">
            <ModalBackgroundMedia />
            <Surface className="relative z-10 h-full px-4 py-3 sm:px-6">
              <Flex justify="between" align="start" gap="sm">
                <Flex gap="xs" align="center">
                  <Surface variant="pill" padding="xs" className="flex items-center gap-2 px-3 py-1">
                    <BrandLogo size={18} />
                    <Text as="span" size="xs" weight="bold">
                      yearbits.
                    </Text>
                  </Surface>
                  {isDemo && <Badge variant="secondary">Demo</Badge>}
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
                          Use keyboard arrows, Spacebar, horizontal swipes, or the scene controls below. Playback pauses automatically while this dialog is open or your tab is inactive.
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
                          All metrics reflect public GitHub calendar data using UTC dates through {recap.period.asOf.slice(0, 10)}.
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
            </Surface>
          </Surface>

          {/* Segmented story progress strip + transport bar */}
          <Stack gap="sm" className="px-4 pt-4 sm:px-6">
            <Flex
              gap="xs"
              align="center"
              role="group"
              aria-label="Story scenes progress"
            >
              {recap.scenes.map((scene, index) => {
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
                    aria-label={`Scene ${index + 1} of ${recap.scenes.length}: ${scene.title}`}
                    aria-current={isCurrent ? "step" : undefined}
                    className="h-5 flex-1 px-0 hover:bg-transparent"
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
                Scene {controller.activeIndex + 1} of {recap.scenes.length} ·{" "}
                {currentScene.title}
              </Text>

              <Flex gap="xs" align="center">
                {controller.hasStarted && !controller.isLast && (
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
                      <Pause className="size-3.5" aria-hidden="true" />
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

          {/* Main story stage */}
          <Surface className="min-h-[340px] px-4 py-5 sm:min-h-[390px] sm:px-6 sm:py-6">
            <SceneTransition sceneKey={currentScene.id}>
              <SceneRenderer
                recap={recap}
                scene={currentScene}
                hasStarted={controller.hasStarted}
                isDemo={isDemo}
                onStart={controller.start}
                onReplay={controller.replay}
              />
            </SceneTransition>
          </Surface>

          <Separator />

          {/* Persistent accessible footer controls */}
          <Surface padding="md" className="bg-muted/35">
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
                    controller.isLast ? undefined : "text-primary-foreground"
                  }
                >
                  Next
                </Text>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </Flex>
          </Surface>
        </Surface>
      </Stack>
    </Container>
  )
}
