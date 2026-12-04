"use client"

import { useEffect, useId, useState } from "react"
import { Download, Film } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Flex } from "@/components/ui/flex"
import { Label } from "@/components/ui/label"
import { ModalDeveloperMedia } from "@/components/ui/media"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { Toggle } from "@/components/ui/toggle"
import { AUDIO_TRACKS, DEFAULT_AUDIO_MIX } from "@/features/audio/story-audio-timeline"
import { COMMON_IANA_TIMEZONES, getBrowserLocalTimezone } from "@/lib/timezone"

import { VIDEO_ASPECTS, VIDEO_RESOLUTIONS, SHORT_VIDEO_SECONDS, videoDimensions, type VideoExportOptions, type VideoJobView } from "../video-export"

const endpoint = "/api/v1/export/video"
const audioLabels = { music: "Music", ambience: "Ambience", effects: "Sound effects" }
const timezoneItems = [
  { value: "local", label: "Browser local" },
  ...COMMON_IANA_TIMEZONES.map((zone) => ({ value: zone, label: zone })),
]
const durationItems = [
  { value: "full", label: "Full story" },
  { value: "short", label: `Up to ${SHORT_VIDEO_SECONDS} seconds` },
] as const
const motionItems = [
  { value: "animated", label: "Animated story" },
  { value: "scenes", label: "Still scenes" },
] as const

function VideoSelect<T extends string>({ label, items, value, onChange, disabled }: {
  label: string
  items: readonly { label: string; value: T }[]
  value: T
  onChange: (value: T) => void
  disabled: boolean
}) {
  const id = useId()
  return (
    <Stack gap="xs">
      <Label htmlFor={id}>{label}</Label>
      <Select items={items} value={value} onValueChange={(value) => { if (value !== null) onChange(value) }} disabled={disabled}>
        <SelectTrigger id={id} className="w-full min-w-0"><SelectValue /></SelectTrigger>
        <SelectContent>{items.map(({ label, value }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
      </Select>
    </Stack>
  )
}

async function requestJob(url: string, options?: RequestInit): Promise<VideoJobView> {
  const response = await fetch(url, { cache: "no-store", ...options })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.id) {
    throw new Error(result?.error?.message ?? "Unable to reach the video renderer. Please retry.")
  }
  return result as VideoJobView
}

export function VideoExportDialog({ username, year, canIncludePrivate, onOpen }: {
  username: string
  year: number
  canIncludePrivate: boolean
  onOpen?: () => void
}) {
  const [aspect, setAspect] = useState<VideoExportOptions["aspect"]>("portrait")
  const [resolution, setResolution] = useState<VideoExportOptions["resolution"]>("1080p")
  const [duration, setDuration] = useState<VideoExportOptions["duration"]>("full")
  const [motion, setMotion] = useState<(typeof motionItems)[number]["value"]>("animated")
  const [timezone, setTimezone] = useState("local")
  const [includePrivate, setIncludePrivate] = useState(false)
  const [audio, setAudio] = useState(DEFAULT_AUDIO_MIX)
  const [job, setJob] = useState<VideoJobView | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rendering = job?.status === "queued" || job?.status === "rendering"
  const busy = submitting || rendering
  const jobId = job?.id
  const expiresAt = job?.status === "ready" ? job.expiresAt : null
  const { width, height } = videoDimensions(aspect, resolution)

  useEffect(() => {
    if (!rendering || !jobId) return
    const query = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let failures = 0

    const refresh = async () => {
      try {
        const updated = await requestJob(`${endpoint}/${jobId}`, { signal: query.signal })
        if (query.signal.aborted) return
        const active = updated.status === "queued" || updated.status === "rendering"
        failures = 0
        setJob(updated)
        setError(null)
        if (active) timer = setTimeout(refresh, 1800)
        else setCancelling(false)
      } catch (problem) {
        if (query.signal.aborted) return
        failures += 1
        if (failures < 3) timer = setTimeout(refresh, 3000)
        else {
          setJob(null)
          setCancelling(false)
          setError(problem instanceof Error ? problem.message : "Unable to check the video export.")
        }
      }
    }
    timer = setTimeout(refresh, 900)
    return () => {
      query.abort()
      clearTimeout(timer)
    }
  }, [jobId, rendering])

  useEffect(() => {
    if (!expiresAt) return
    const timer = setTimeout(() => {
      setJob(null)
      setIncludePrivate(false)
      setError("The download expired. Render a new video to get another link.")
    }, Math.max(0, expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [expiresAt])

  async function startRender() {
    if (busy) return
    setSubmitting(true)
    setError(null)
    setJob(null)
    const options: VideoExportOptions = {
      username, year, aspect, resolution, duration, motion,
      timezone: timezone === "local" ? getBrowserLocalTimezone() : timezone,
      includePrivate: canIncludePrivate && includePrivate,
      audio,
    }
    try {
      setJob(await requestJob(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options),
      }))
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Unable to start the video export.")
    } finally {
      setSubmitting(false)
      setIncludePrivate(false)
    }
  }

  async function cancelRender() {
    if (!jobId || cancelling) return
    setCancelling(true)
    try {
      const result = await requestJob(`${endpoint}/${jobId}`, { method: "DELETE" })
      setJob(result)
      if (result.status !== "rendering") setCancelling(false)
    } catch (problem) {
      setCancelling(false)
      setError(problem instanceof Error ? problem.message : "Unable to cancel the video export.")
    }
  }

  const status = submitting ? "Preparing the video request…"
    : cancelling ? "Canceling video render…"
    : job?.status === "queued" ? "Waiting in the render queue…"
    : job?.status === "rendering"
      ? job.progress > 0 ? `Rendering your video… ${job.progress}%` : "Preparing the video renderer…"
    : job?.status === "ready" ? "Your video is ready. The download link expires in 15 minutes."
    : job?.status === "cancelled" ? "Video render canceled." : null
  const failure = error ?? (job?.status === "failed" ? job.error ?? "The video render failed. Please retry." : null)

  return (
    <Dialog onOpenChange={(open) => { if (open) onOpen?.() }}>
      <DialogTrigger render={<Button type="button" variant="secondary" className="w-full rounded-full sm:w-auto" />}>
        <Film aria-hidden="true" />
        Download Video
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Download your Yearbits video</DialogTitle>
          <DialogDescription>Choose how to render your GitHub story as an MP4.</DialogDescription>
        </DialogHeader>
        <Stack gap="md" data-story-interactive="">
          <Surface variant="card" padding="sm">
            <Flex gap="sm" align="center" justify="between" className="flex-col sm:flex-row">
              <ModalDeveloperMedia className="max-w-[140px] shrink-0 sm:max-w-[160px]" interactive={false} />
              <Stack gap="xs" className="min-w-0 flex-1">
                <Flex gap="xs" wrap="wrap" align="center">
                  <Badge variant="secondary">{year} (UTC)</Badge>
                  <Badge variant="outline">{width} × {height}</Badge>
                  <Badge variant="outline">{duration === "short" ? `≤ ${SHORT_VIDEO_SECONDS}s` : "~73s full story"}</Badge>
                </Flex>
                <Text size="xs" tone="muted">
                  {motion === "scenes"
                    ? "Shows a still from each story scene with synchronized audio."
                    : "Captures the living world and camera movement at 30 FPS. This can take several minutes."}
                </Text>
              </Stack>
            </Flex>
          </Surface>
          <Surface className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <VideoSelect label="Aspect ratio" items={VIDEO_ASPECTS.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} value={aspect} onChange={setAspect} disabled={busy} />
            <VideoSelect label="Resolution" items={VIDEO_RESOLUTIONS.map((value) => {
              const size = videoDimensions(aspect, value)
              return { value, label: `${size.width} × ${size.height}` }
            })} value={resolution} onChange={setResolution} disabled={busy} />
            <VideoSelect label="Duration" items={durationItems} value={duration} onChange={setDuration} disabled={busy} />
            <VideoSelect label="Coding time zone" items={timezoneItems} value={timezone} onChange={setTimezone} disabled={busy} />
            <VideoSelect label="Motion" items={motionItems} value={motion} onChange={setMotion} disabled={busy} />
          </Surface>
          <Stack gap="xs">
            <Text size="sm" weight="semibold">Audio</Text>
            <Flex gap="xs" wrap="wrap" role="group" aria-label="Video audio layers">
              {AUDIO_TRACKS.map((track) => (
                <Toggle key={track} type="button" size="sm" variant="outline" disabled={busy} pressed={audio[track]}
                  onPressedChange={(pressed) => setAudio((current) => ({ ...current, [track]: pressed }))}>
                  {audioLabels[track]}
                </Toggle>
              ))}
            </Flex>
          </Stack>
          {canIncludePrivate && (
            <Surface variant="muted" padding="sm">
              <Stack gap="xs" align="start">
                <Toggle type="button" variant="outline" className="h-auto min-h-8 max-w-full whitespace-normal text-left" pressed={includePrivate} onPressedChange={setIncludePrivate} disabled={busy}>
                  Include private contribution totals
                </Toggle>
                <Text size="xs" tone="muted">Anyone who receives the MP4 can see the totals you include.</Text>
              </Stack>
            </Surface>
          )}
          {failure && (
            <Alert variant="destructive">
              <AlertTitle>Video export</AlertTitle>
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}
          {status && <Text size="sm" tone="muted" role="status">{status}</Text>}
          {job?.status === "rendering" && job.progress > 0 && <Progress value={job.progress} aria-label="Video render progress" />}
          <Flex gap="sm" wrap="wrap" justify="end">
            {rendering ? (
              <Button type="button" variant="outline" disabled={cancelling} onClick={cancelRender}>Cancel render</Button>
            ) : job?.status === "ready" ? (
              <>
                <Button type="button" variant="outline" onClick={() => setJob(null)}>New video</Button>
                <AppLink href={`${endpoint}/${job.id}?download=1`} native variant="primary">
                  <Download className="size-4" aria-hidden="true" /> Download MP4
                </AppLink>
              </>
            ) : (
              <Button type="button" disabled={submitting} onClick={startRender} className="rounded-full">
                {submitting && <Spinner aria-hidden="true" />}
                {failure ? "Retry render" : "Render MP4"}
              </Button>
            )}
          </Flex>
          <Text size="xs" tone="muted" className="sr-only">Output dimensions {width} by {height} pixels.</Text>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}
