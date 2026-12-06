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
import type { Recap } from "@/features/wrapped"
import { getBrowserLocalTimezone } from "@/lib/timezone"

import type { BrowserVideoInput } from "../client/render-browser-video"

export function VideoExportAction({ recap, onStart }: { recap: Recap; onStart?: () => void }) {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [download, setDownload] = useState<{ url: string; filename: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [canceled, setCanceled] = useState(false)
  const active = useRef<AbortController | null>(null)
  const downloadLink = useRef<HTMLAnchorElement>(null)
  const privateDescription = useId()
  const includesPrivate = recap.insights?.overview?.privateScopeIncluded === true

  useEffect(() => () => {
    const controller = active.current
    active.current = null
    controller?.abort()
  }, [])

  useEffect(() => {
    if (!download) return
    downloadLink.current?.click()
    return () => URL.revokeObjectURL(download.url)
  }, [download])

  async function startRender() {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setProgress(null)
    setDownload(null)
    setError(null)
    setCanceled(false)
    let audioContext: AudioContext | undefined
    try {
      if (typeof AudioContext === "undefined" || typeof MediaRecorder === "undefined") {
        throw new Error("This browser cannot record a video. Try a current version of Chrome, Edge, Firefox, or Safari.")
      }
      audioContext = new AudioContext()
      // Request audio access in the original click, before loading the encoder.
      const resumeAudio = audioContext.resume()
      onStart?.()
      const [{ renderBrowserVideo }, { buildGitHubStoryManifest }, { localizeVideoRecap }] = await Promise.all([
        import("../client/render-browser-video"),
        import("@/features/github/scenes/build-story-manifest"),
        import("../video-recap"),
        resumeAudio,
      ])
      controller.signal.throwIfAborted()
      const input: BrowserVideoInput = {
        manifest: buildGitHubStoryManifest(localizeVideoRecap(recap, getBrowserLocalTimezone())),
        username: recap.profile.username,
        displayName: recap.profile.displayName,
        asOf: recap.period.asOf.slice(0, 10),
      }
      const blob = await renderBrowserVideo(input, audioContext, controller.signal, setProgress)
      controller.signal.throwIfAborted()
      const extension = blob.type.startsWith("video/mp4") ? "mp4" : "webm"
      const username = recap.profile.username.toLowerCase().replace(/[^a-z0-9-]/g, "-")
      setDownload({
        url: URL.createObjectURL(blob),
        filename: `yearbits-github-${username}-${input.manifest.year}${includesPrivate ? "-private-totals" : ""}.${extension}`,
      })
    } catch (problem) {
      if (active.current === controller) {
        if (controller.signal.aborted) setCanceled(true)
        else setError(problem instanceof Error ? problem.message : "Unable to record the video. Please retry.")
      }
    } finally {
      if (audioContext && audioContext.state !== "closed") void audioContext.close().catch(() => {})
      if (active.current === controller) {
        active.current = null
        setBusy(false)
      }
    }
  }

  return (
    <Stack gap="xs" align="start" className="w-full min-w-0 sm:w-auto" data-story-interactive="">
      <Button type="button" variant="secondary" className="w-full rounded-full sm:w-auto"
        disabled={busy} onClick={startRender} aria-describedby={includesPrivate ? privateDescription : undefined}>
        {busy ? <Spinner aria-hidden="true" /> : <Film aria-hidden="true" />}
        {error && !busy ? "Retry Video Download" : "Download Video"}
      </Button>
      {includesPrivate && <Text id={privateDescription} size="xs" tone="muted">
        Your video includes private contribution totals.
      </Text>}
      {busy && <>
        <Text size="sm" tone="muted" role="status">
          {progress === null ? "Preparing story assets…" : `Recording your video… ${progress}%`}
        </Text>
        <Text size="xs" tone="muted">Keep this tab open until recording finishes.</Text>
        {progress !== null && <Progress className="w-full min-w-32" value={progress} aria-label="Video recording progress" />}
        <Button type="button" variant="outline" size="sm" onClick={() => active.current?.abort()}>
          Cancel recording
        </Button>
      </>}
      {canceled && <Text size="sm" tone="muted" role="status">Video recording canceled.</Text>}
      {download && <AppLink ref={downloadLink} href={download.url} native
        download={download.filename} variant="outline" size="sm">
        <Download className="size-4" aria-hidden="true" /> Save Video
      </AppLink>}
      {error && <Alert variant="destructive">
        <AlertTitle>Video export</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>}
    </Stack>
  )
}
