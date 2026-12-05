"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { SlidersHorizontal, Volume2, VolumeX } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Flex } from "@/components/ui/flex"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { Toggle } from "@/components/ui/toggle"
import type { StoryPlayerController } from "@/features/story-player/hooks/use-story-player"
import type { StoryManifest } from "@/features/story-player/lib/story-manifest"

import { StoryAudioPlayer } from "./story-audio-player"
import {
  AUDIO_TRACKS,
  DEFAULT_AUDIO_MIX,
  buildStoryAudioTimeline,
} from "./story-audio-timeline"

const labels = {
  music: "Music",
  ambience: "Ambience",
  effects: "Sound effects",
}

export function StoryAudioControls({
  manifest,
  controller: { activeIndex, isPlaying, getSceneElapsedMs, seekRevision, isReducedMotion },
}: {
  manifest: StoryManifest
  controller: StoryPlayerController
}) {
  const [status, setStatus] = useState<
    "muted" | "loading" | "blocked" | "enabled" | "failed"
  >("loading")
  const [volume, setVolume] = useState(65)
  const [mix, setMix] = useState(DEFAULT_AUDIO_MIX)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const volumeId = useId()
  const engine = useRef<StoryAudioPlayer | null>(null)
  const request = useRef<AbortController | null>(null)
  const timeline = useMemo(() => buildStoryAudioTimeline(manifest), [manifest])
  const sceneStart = manifest.scenes[activeIndex].startFrame / manifest.fps

  useEffect(() => {
    if (status === "enabled") engine.current?.mix(volume / 100, mix)
  }, [mix, status, volume])

  useEffect(() => {
    const player = engine.current
    if (!player) return
    if (status !== "enabled" || !isPlaying) {
      player.pause()
      return
    }

    const sync = () =>
      player.sync(
        timeline,
        sceneStart + getSceneElapsedMs() / 1000,
        seekRevision
      )
    sync()
    const timer = window.setInterval(sync, 650)
    return () => window.clearInterval(timer)
  }, [getSceneElapsedMs, isPlaying, sceneStart, seekRevision, status, timeline])

  const enableAudio = useCallback(async () => {
    request.current?.abort()
    const attempt = new AbortController()
    request.current = attempt
    setStatus("loading")
    try {
      const player = engine.current ?? new StoryAudioPlayer(new AudioContext())
      engine.current = player
      const assets = player.load(timeline, attempt.signal).then(() => {
        if (!attempt.signal.aborted && !player.isRunning) setStatus("blocked")
      })
      await Promise.all([
        player.resume().catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "NotAllowedError")) throw error
        }),
        assets,
      ])
      if (!attempt.signal.aborted && player.isRunning) setStatus("enabled")
    } catch {
      if (!attempt.signal.aborted) {
        attempt.abort()
        engine.current?.dispose()
        engine.current = null
        setStatus("failed")
      }
    }
  }, [timeline])

  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      if (!cancelled) void enableAudio()
    })
    return () => {
      cancelled = true
      request.current?.abort()
      engine.current?.dispose()
      engine.current = null
    }
  }, [enableAudio])

  useEffect(() => {
    if (status !== "loading" && status !== "blocked") return
    const unlock = () => {
      const player = engine.current
      if (player && !player.isRunning) {
        void player.resume().then(() => {
          if (status === "blocked" && player.isRunning && engine.current === player) setStatus("enabled")
        }).catch(() => undefined)
      }
    }
    window.addEventListener("pointerup", unlock, true)
    window.addEventListener("keydown", unlock, true)
    return () => {
      window.removeEventListener("pointerup", unlock, true)
      window.removeEventListener("keydown", unlock, true)
    }
  }, [status])

  function toggleAudio() {
    if (status === "enabled") {
      request.current?.abort()
      engine.current?.pause()
      setStatus("muted")
    } else {
      void enableAudio()
    }
  }

  const enabled = status === "enabled"
  return (
    <Surface variant="card" padding="sm" data-story-audio="">
      <Stack gap="xs">
        <Flex gap="sm" wrap="wrap" justify="between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleAudio}
            className="rounded-full"
            aria-pressed={enabled}
          >
            {enabled ? (
              <Volume2 aria-hidden="true" />
            ) : (
              <VolumeX aria-hidden="true" />
            )}
            Story audio
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((visible) => !visible)}
          >
            <SlidersHorizontal aria-hidden="true" />
            Audio settings
          </Button>
        </Flex>
        {status === "loading" && (
          <Text size="xs" tone="muted" role="status">
            Loading story audio…
          </Text>
        )}
        {status === "blocked" && !isReducedMotion && (
          <Text size="xs" tone="muted" role="status">
            Select the scene or Story audio to enable sound.
          </Text>
        )}
        {status === "failed" && (
          <Text size="xs" tone="muted" role="status">
            Story audio is unavailable. Use Story audio to retry.
          </Text>
        )}
        <Surface id={panelId} hidden={!open}>
          <Stack gap="sm" className="pt-1">
            <Stack gap="xs">
              <Flex justify="between" gap="sm">
                <Label htmlFor={volumeId}>Volume</Label>
                <Text size="xs" tone="muted" tabular>
                  {volume}%
                </Text>
              </Flex>
              <Input
                id={volumeId}
                type="range"
                className="h-7 border-0 bg-transparent px-1 py-0 accent-primary shadow-tactile-flat"
                min={0}
                max={100}
                step={5}
                value={volume}
                aria-valuetext={`${volume}%`}
                onChange={(event) =>
                  setVolume(event.currentTarget.valueAsNumber)
                }
              />
            </Stack>
            <Flex gap="xs" wrap="wrap" role="group" aria-label="Audio layers">
              {AUDIO_TRACKS.map((track) => (
                <Toggle
                  key={track}
                  type="button"
                  variant="outline"
                  size="sm"
                  pressed={mix[track]}
                  onPressedChange={(pressed) =>
                    setMix((current) => ({ ...current, [track]: pressed }))
                  }
                >
                  {labels[track]}
                </Toggle>
              ))}
            </Flex>
          </Stack>
        </Surface>
      </Stack>
    </Surface>
  )
}
