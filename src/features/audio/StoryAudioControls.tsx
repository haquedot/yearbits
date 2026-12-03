"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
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
  controller: { activeIndex, isPlaying, getSceneElapsedMs, seekRevision },
}: {
  manifest: StoryManifest
  controller: StoryPlayerController
}) {
  const [status, setStatus] = useState<
    "muted" | "loading" | "enabled" | "failed"
  >("muted")
  const [volume, setVolume] = useState(65)
  const [mix, setMix] = useState(DEFAULT_AUDIO_MIX)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const volumeId = useId()
  const engine = useRef<StoryAudioPlayer | null>(null)
  const request = useRef<AbortController | null>(null)
  const timeline = useMemo(() => buildStoryAudioTimeline(manifest), [manifest])
  const sceneStart = manifest.scenes[activeIndex].startFrame / manifest.fps

  useEffect(
    () => () => {
      request.current?.abort()
      engine.current?.dispose()
      engine.current = null
    },
    []
  )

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

  async function toggleAudio() {
    if (status === "enabled" || status === "loading") {
      request.current?.abort()
      engine.current?.pause()
      setStatus("muted")
      return
    }

    const attempt = new AbortController()
    request.current = attempt
    setStatus("loading")
    try {
      const player = engine.current ?? new StoryAudioPlayer(new AudioContext())
      engine.current = player
      // Resume inside the click so browsers can observe the user's opt-in.
      await Promise.all([
        player.resume(),
        player.load(timeline, attempt.signal),
      ])
      if (!attempt.signal.aborted) setStatus("enabled")
    } catch {
      if (!attempt.signal.aborted) {
        attempt.abort()
        engine.current?.dispose()
        engine.current = null
        setStatus("failed")
      }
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
