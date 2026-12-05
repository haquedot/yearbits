"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Download, Film } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { DEFAULT_AUDIO_MIX } from "@/features/audio/story-audio-timeline"
import { getBrowserLocalTimezone } from "@/lib/timezone"

import type { VideoExportOptions, VideoJobView } from "../video-export"

const endpoint = "/api/v1/export/video"

async function requestJob(url: string, options?: RequestInit): Promise<VideoJobView> {
  const response = await fetch(url, { cache: "no-store", ...options })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.id) {
    throw new Error(result?.error?.message ?? "Unable to reach the video renderer. Please retry.")
  }
  return result as VideoJobView
}

export function VideoExportAction({ username, year, canIncludePrivate, onStart }: {
  username: string
  year: number
  canIncludePrivate: boolean
  onStart?: () => void
}) {
  const [job, setJob] = useState<VideoJobView | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const privateDescription = useId()
  const downloadLink = useRef<HTMLAnchorElement>(null)
  const startedDownload = useRef<string | null>(null)
  const rendering = job?.status === "queued" || job?.status === "rendering"
  const busy = submitting || rendering
  const jobId = job?.id
  const expiresAt = job?.status === "ready" ? job.expiresAt : null
  const downloadUrl = job?.status === "ready" ? `${endpoint}/${job.id}?download=1` : null

  useEffect(() => {
    if (!rendering || !jobId) return
    const query = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let failures = 0
    const refresh = async () => {
      try {
        const updated = await requestJob(`${endpoint}/${jobId}`, { signal: query.signal })
        if (query.signal.aborted) return
        failures = 0
        setJob(updated)
        setError(null)
        if (updated.status === "queued" || updated.status === "rendering") {
          timer = setTimeout(refresh, 1800)
        } else {
          setCancelling(false)
        }
      } catch (problem) {
        if (query.signal.aborted) return
        failures += 1
        if (failures < 3) {
          timer = setTimeout(refresh, 3000)
        } else {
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
    if (!downloadUrl || !jobId || startedDownload.current === jobId) return
    startedDownload.current = jobId
    downloadLink.current?.click()
  }, [downloadUrl, jobId])

  useEffect(() => {
    if (!expiresAt) return
    const timer = setTimeout(() => {
      setJob(null)
      setError("The download expired. Render a new video to get another link.")
    }, Math.max(0, expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [expiresAt])

  async function startRender() {
    if (busy) return
    onStart?.()
    setSubmitting(true)
    setError(null)
    setJob(null)
    const options: VideoExportOptions = {
      username, year, aspect: "portrait", resolution: "1080p", duration: "full",
      motion: "animated", timezone: getBrowserLocalTimezone(),
      includePrivate: canIncludePrivate, audio: DEFAULT_AUDIO_MIX,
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
    }
  }

  async function cancelRender() {
    if (!jobId || cancelling) return
    // A ready response may arrive while cancellation is in flight.
    startedDownload.current = jobId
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
    : job?.status === "ready" ? "Your video is ready."
    : job?.status === "cancelled" ? "Video render canceled." : null
  const failure = error ?? (job?.status === "failed" ? job.error ?? "The video render failed. Please retry." : null)

  return (
    <Stack gap="xs" align="start" className="w-full min-w-0 sm:w-auto" data-story-interactive="">
      <Button
        type="button"
        variant="secondary"
        className="w-full rounded-full sm:w-auto"
        disabled={busy}
        onClick={startRender}
        aria-describedby={canIncludePrivate ? privateDescription : undefined}
      >
        {submitting ? <Spinner aria-hidden="true" /> : <Film aria-hidden="true" />}
        {failure && !busy ? "Retry Video Download" : "Download Video"}
      </Button>
      {canIncludePrivate && (
        <Text id={privateDescription} size="xs" tone="muted">
          Your video includes private contribution totals.
        </Text>
      )}
      {status && <Text size="sm" tone="muted" role="status">{status}</Text>}
      {job?.status === "rendering" && job.progress > 0 && (
        <Progress value={job.progress} aria-label="Video render progress" />
      )}
      {rendering && (
        <Button type="button" variant="outline" size="sm" disabled={cancelling} onClick={cancelRender}>
          Cancel render
        </Button>
      )}
      {downloadUrl && (
        <AppLink ref={downloadLink} href={downloadUrl} native download variant="outline" size="sm">
          <Download className="size-4" aria-hidden="true" /> Download MP4
        </AppLink>
      )}
      {failure && (
        <Alert variant="destructive">
          <AlertTitle>Video export</AlertTitle>
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
    </Stack>
  )
}
