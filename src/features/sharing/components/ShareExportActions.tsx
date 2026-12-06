"use client"

import * as React from "react"
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ImageIcon,
  Share2,
} from "lucide-react"
import Image from "next/image"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Input } from "@/components/ui/input"
import { SocialIcon, type SocialIconName } from "@/components/ui/social-icon"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { DEFAULT_APP_URL, normalizeAppUrl } from "@/config/app"
import {
  buildCanonicalExportPath,
  buildCanonicalRecapPath,
  buildSafeExportFilename,
} from "@/features/sharing/lib/canonical-url"
import { VideoExportAction } from "@/features/video-export/components/VideoExportAction"
import type { PlatformId, Recap } from "@/features/wrapped"
import { getBrowserLocalTimezone } from "@/lib/timezone"

export interface ShareExportActionsProps {
  platform: PlatformId
  username: string
  displayName: string
  year: number
  isYearToDate: boolean
  canonicalShareUrl?: string
  appBaseUrl?: string
  recap?: Recap
  onVideoExportStart?: () => void
  compact?: boolean
}

const subscribeEmpty = () => () => {}

interface SocialShareChannel {
  id: SocialIconName
  label: string
  buildUrl?: (params: { url: string; template: string; title: string }) => string
  copiesCaptionFirst?: boolean
  captionHint?: string
}

const SOCIAL_SHARE_CHANNELS: readonly SocialShareChannel[] = [
  {
    id: "x",
    label: "X",
    buildUrl: ({ template }) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(template)}`,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    buildUrl: ({ url }) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    copiesCaptionFirst: true,
    captionHint: "Template copied — paste it into your LinkedIn post!",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    buildUrl: ({ template }) =>
      `https://wa.me/?text=${encodeURIComponent(template)}`,
  },
  {
    id: "instagram",
    label: "Instagram",
    buildUrl: () => "https://www.instagram.com/",
    copiesCaptionFirst: true,
    captionHint: "Caption & link copied — paste in Instagram Stories or bio!",
  },
  {
    id: "facebook",
    label: "Facebook",
    buildUrl: ({ url, template }) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(template)}`,
  },
  {
    id: "reddit",
    label: "Reddit",
    buildUrl: ({ url, title }) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
  },
  {
    id: "telegram",
    label: "Telegram",
    buildUrl: ({ url, template }) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(template)}`,
  },
]

export function ShareExportActions({
  platform,
  username,
  displayName,
  year,
  isYearToDate,
  canonicalShareUrl,
  appBaseUrl,
  recap,
  onVideoExportStart,
  compact = false,
}: ShareExportActionsProps) {
  const normalizedUsername = username.toLowerCase()
  const exportUrl = buildCanonicalExportPath(
    platform,
    normalizedUsername,
    year,
    "square"
  )
  const filename = buildSafeExportFilename(platform, normalizedUsername, year)

  const clientOrigin = React.useSyncExternalStore(
    subscribeEmpty,
    () => (typeof window !== "undefined" ? window.location.origin : ""),
    () => ""
  )
  const canNativeShare = React.useSyncExternalStore(
    subscribeEmpty,
    () =>
      typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false
  )
  const resolvedBaseUrl = React.useMemo(() => {
    if (appBaseUrl) {
      return normalizeAppUrl(appBaseUrl)
    }
    if (canonicalShareUrl) {
      try {
        return normalizeAppUrl(new URL(canonicalShareUrl).origin)
      } catch {
        // fallback below
      }
    }
    return normalizeAppUrl(clientOrigin || DEFAULT_APP_URL)
  }, [appBaseUrl, canonicalShareUrl, clientOrigin])

  const resolvedShareUrl = React.useMemo(() => {
    if (canonicalShareUrl) {
      return canonicalShareUrl
    }
    const relativePath = buildCanonicalRecapPath(
      platform,
      normalizedUsername,
      year
    )
    return `${resolvedBaseUrl}${relativePath}`
  }, [canonicalShareUrl, normalizedUsername, platform, resolvedBaseUrl, year])

  const checkYourOwnUrl = React.useMemo(
    () => `${resolvedBaseUrl}/${platform}/${normalizedUsername}`,
    [normalizedUsername, platform, resolvedBaseUrl]
  )

  const defaultTemplate = React.useMemo(
    () =>
      `Explore ${displayName}'s ${year} Yearbits (@${normalizedUsername}) — check your own at ${checkYourOwnUrl}`,
    [checkYourOwnUrl, displayName, normalizedUsername, year]
  )

  const [customShareTemplate, setCustomShareTemplate] = React.useState<
    string | null
  >(null)
  const shareTemplate = customShareTemplate ?? defaultTemplate

  const [copied, setCopied] = React.useState(false)
  const [templateCopied, setTemplateCopied] = React.useState(false)
  const [manualCopyOpen, setManualCopyOpen] = React.useState(false)
  const [shareDialogOpen, setShareDialogOpen] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [downloadError, setDownloadError] = React.useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [preview, setPreview] = React.useState<{ url: string; filename: string } | null>(null)
  const previewRequest = React.useRef<AbortController | null>(null)
  const [includePrivatePng, setIncludePrivatePng] = React.useState(false)
  const privatePngDescription = React.useId()
  const canIncludePrivate = platform === "github" && recap?.insights?.overview?.privateScopeIncluded === true
  React.useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url)
    }
  }, [preview])
  React.useEffect(() => () => previewRequest.current?.abort(), [])
  const copyTextSafe = async (value: string): Promise<boolean> => {
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== "function"
    ) {
      return false
    }
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      return false
    }
  }

  const handleCopyLink = async () => {
    const ok = await copyTextSafe(resolvedShareUrl)
    if (!ok) {
      setManualCopyOpen(true)
      return
    }
    setCopied(true)
    toast.success("Canonical link copied to clipboard")
    window.setTimeout(() => {
      setCopied(false)
    }, 2200)
  }

  const handleCopyTemplate = async () => {
    const ok = await copyTextSafe(shareTemplate)
    if (!ok) {
      setManualCopyOpen(true)
      return
    }
    setTemplateCopied(true)
    toast.success("Share message copied to clipboard")
    window.setTimeout(() => {
      setTemplateCopied(false)
    }, 2200)
  }

  const handleSocialChannelClick = async (channel: SocialShareChannel) => {
    if (channel.copiesCaptionFirst) {
      await copyTextSafe(shareTemplate)
      if (channel.captionHint) {
        toast.success(channel.captionHint)
      }
    }
    const shareHref = channel.buildUrl?.({
      url: resolvedShareUrl,
      template: shareTemplate,
      title: `${displayName}'s ${year} Yearbits`,
    })
    if (shareHref) {
      window.open(shareHref, "_blank", "noopener,noreferrer")
    }
  }

  const handleNativeShare = async () => {
    if (
      typeof navigator === "undefined" ||
      typeof navigator.share !== "function"
    ) {
      setManualCopyOpen(true)
      return
    }

    try {
      await navigator.share({
        title: `${displayName}'s ${year} Yearbits`,
        text: shareTemplate,
        url: resolvedShareUrl,
      })
      toast.success("Recap shared")
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        // User canceled native share dialog; stay quiet without false success/error
        return
      }
      setManualCopyOpen(true)
    }
  }

  const requestPng = async (mode: "download" | "preview", signal?: AbortSignal) => {
    if (isDownloading) {
      return
    }
    setIsDownloading(true)
    setDownloadError(null)
    const includeOwnerAggregate = canIncludePrivate && includePrivatePng

    try {
      const timezone = getBrowserLocalTimezone()
      const url = platform === "github" && timezone !== "UTC"
        ? `${exportUrl}&timezone=${encodeURIComponent(timezone)}`
        : exportUrl
      const response = await fetch(url, {
        method: includeOwnerAggregate ? "POST" : "GET",
        headers: { Accept: "image/png" },
        ...(signal ? { signal } : {}),
      })

      const contentType = response.headers.get("content-type") ?? ""
      if (!response.ok || !contentType.includes("image/png")) {
        let message = "Unable to export PNG card right now."
        try {
          const errorJson = (await response.json()) as {
            error?: { message?: string; retryAfterSeconds?: number }
          }
          if (errorJson?.error?.message) {
            message = errorJson.error.message
            if (errorJson.error.retryAfterSeconds !== undefined) {
              message = `${message} Wait ~${errorJson.error.retryAfterSeconds}s before retrying.`
            }
          }
        } catch {
          // Non-JSON error body
        }
        if (signal?.aborted) return
        setDownloadError(message)
        toast.error(message)
        return
      }

      const blob = await response.blob()
      if (signal?.aborted) return
      const objectUrl = window.URL.createObjectURL(blob)
      const requestedFilename = includeOwnerAggregate
        ? buildSafeExportFilename(platform, normalizedUsername, year, true)
        : filename
      if (mode === "preview") {
        setPreview({ url: objectUrl, filename: requestedFilename })
        return
      }
      downloadPng(objectUrl, requestedFilename)
      window.URL.revokeObjectURL(objectUrl)
    } catch {
      if (signal?.aborted) return
      const fallback = "Network interruption while downloading PNG. Please retry."
      setDownloadError(fallback)
      toast.error(fallback)
    } finally {
      setIsDownloading(false)
      if (mode === "download") setIncludePrivatePng(false)
    }
  }

  const downloadPng = (url: string, name: string) => {
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = name
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    toast.success(`Downloaded ${name}`)
  }

  return (
    <Stack gap="sm">
      {canIncludePrivate && (
        <Stack gap="xs" align="start">
          <Toggle
            type="button"
            variant="outline"
            className="h-auto min-h-8 max-w-full whitespace-normal text-left"
            aria-describedby={privatePngDescription}
            disabled={isDownloading}
            pressed={includePrivatePng}
            onPressedChange={setIncludePrivatePng}
          >
            Include private contribution totals in PNG
          </Toggle>
          <Text id={privatePngDescription} size="xs" tone="muted">
            Anyone who receives the PNG can see the totals you include.
          </Text>
        </Stack>
      )}
      <Surface
        className={`flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 ${
          compact ? "sm:justify-center" : "sm:justify-start"
        }`}
      >
        <Button
          type="button"
          variant="default"
          size="default"
          disabled={isDownloading}
          onClick={() => void requestPng("download")}
          className="w-full gap-2 rounded-full px-5 sm:w-auto"
        >
          {isDownloading ? (
            <Spinner className="size-4 text-primary-foreground" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          <Text
            as="span"
            size="sm"
            weight="semibold"
            className="text-primary-foreground"
          >
            {isDownloading ? "Preparing PNG..." : canIncludePrivate && includePrivatePng ? "Download PNG with Private Totals" : "Download Your Yearbits"}
          </Text>
        </Button>

        <Dialog open={previewOpen} onOpenChange={(open) => {
          setPreviewOpen(open)
          setPreview(null)
          if (open) {
            previewRequest.current = new AbortController()
            void requestPng("preview", previewRequest.current.signal)
          } else {
            previewRequest.current?.abort()
          }
        }}>
          <DialogTrigger render={<Button type="button" variant="outline"
            className="w-full gap-2 rounded-full px-4 sm:w-auto" disabled={isDownloading} />}>
            <ImageIcon className="size-4" aria-hidden="true" />
            Preview PNG
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>PNG preview</DialogTitle>
              <DialogDescription>
                {canIncludePrivate && includePrivatePng
                  ? "This image includes authorized private contribution totals."
                  : "This image includes publicly available contribution data."}
              </DialogDescription>
            </DialogHeader>
            {preview && (
              <>
                <Image unoptimized src={preview.url} width={1080} height={1080}
                  alt={`${displayName}'s ${year} Yearbits export. Recap statistics are available in the summary.`}
                  className="h-auto w-full rounded-xl border shadow-tactile" />
                <Button type="button" onClick={() => {
                  downloadPng(preview.url, preview.filename)
                  setPreviewOpen(false)
                  setPreview(null)
                  setIncludePrivatePng(false)
                }}>
                  Download PNG
                </Button>
              </>
            )}
            {isDownloading && <Text role="status">Preparing PNG…</Text>}
            {downloadError && <Alert variant="destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertTitle>PNG preview unavailable</AlertTitle>
              <AlertDescription>{downloadError}</AlertDescription>
            </Alert>}
          </DialogContent>
        </Dialog>

        <Grid columns={2} gap="xs" className="grid-cols-2 sm:contents">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={handleCopyLink}
            className="w-full gap-2 rounded-full px-4 sm:w-auto"
          >
            {copied ? (
              <Check className="size-4 text-status-success" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            <Text as="span" size="sm" weight="semibold">
              {copied ? "Link Copied" : "Copy Link"}
            </Text>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => setShareDialogOpen(true)}
            className="w-full gap-2 rounded-full px-4 sm:w-auto"
          >
            <Share2 className="size-4" aria-hidden="true" />
            <Text as="span" size="sm" weight="semibold">
              Share
            </Text>
          </Button>
        </Grid>

        {platform === "github" && recap && (
          <VideoExportAction
            username={normalizedUsername}
            year={year}
            canIncludePrivate={canIncludePrivate}
            onStart={onVideoExportStart}
          />
        )}
      </Surface>

      {downloadError && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertTitle>PNG export failed</AlertTitle>
          <AlertDescription>{downloadError}</AlertDescription>
        </Alert>
      )}

      {!compact && (
        <Surface variant="muted" padding="xs" className="px-3 py-2">
          <Text size="xs" tone="muted">
            Canonical link shares the public UTC recap URL ({resolvedShareUrl}).{" "}
            {isYearToDate
              ? "Current-year recaps update periodically as public contributions are fetched."
              : "Live links reflect the latest cached public snapshot rather than permanent immutable storage."}
          </Text>
        </Surface>
      )}

      {/* Rich Social Share Modal */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Share Your {year} Yearbits</DialogTitle>
            <DialogDescription>
              Pick a platform or customize the post template below so friends can check their own at{" "}
              <Text as="span" size="xs" className="font-mono text-foreground">
                {checkYourOwnUrl}
              </Text>
              .
            </DialogDescription>
          </DialogHeader>

          <Stack gap="md">
            <Grid columns={4} gap="xs">
              {SOCIAL_SHARE_CHANNELS.map((channel) => (
                <Button
                  key={channel.id}
                  type="button"
                  variant="outline"
                  onClick={() => handleSocialChannelClick(channel)}
                  aria-label={`Share on ${channel.label}`}
                  className="h-auto flex-col gap-1.5 rounded-2xl py-3"
                >
                  <SocialIcon name={channel.id} className="size-5 text-primary" />
                  <Text as="span" size="xs" weight="medium">
                    {channel.label}
                  </Text>
                </Button>
              ))}

              {canNativeShare && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleNativeShare}
                  aria-label="Open device share sheet"
                  className="h-auto flex-col gap-1.5 rounded-2xl py-3"
                >
                  <Share2 className="size-5 text-primary" aria-hidden="true" />
                  <Text as="span" size="xs" weight="medium">
                    More Apps
                  </Text>
                </Button>
              )}
            </Grid>

            <Stack gap="xs">
              <Flex justify="between" align="center" gap="sm">
                <Text size="xs" weight="semibold" tone="muted">
                  Share Message Template
                </Text>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleCopyTemplate}
                  className="gap-1.5 rounded-full"
                >
                  {templateCopied ? (
                    <Check className="size-3.5 text-status-success" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" aria-hidden="true" />
                  )}
                  <Text as="span" size="xs" weight="semibold">
                    {templateCopied ? "Copied" : "Copy Template"}
                  </Text>
                </Button>
              </Flex>
              <Textarea
                rows={3}
                value={shareTemplate}
                onChange={(event) => setCustomShareTemplate(event.target.value)}
                aria-label="Share message template"
                className="text-xs"
              />
            </Stack>

            <Stack gap="xs">
              <Text size="xs" weight="semibold" tone="muted">
                Direct Recap Link
              </Text>
              <Flex gap="xs" align="center">
                <Input
                  readOnly
                  value={resolvedShareUrl}
                  aria-label="Direct canonical recap URL"
                  onFocus={(event) => event.currentTarget.select()}
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  className="shrink-0 gap-1.5"
                >
                  <Copy className="size-3.5" aria-hidden="true" />
                  <Text as="span" size="xs" weight="semibold">
                    Copy
                  </Text>
                </Button>
              </Flex>
            </Stack>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* Manual copy fallback modal when browser blocks clipboard access */}
      <Dialog open={manualCopyOpen} onOpenChange={setManualCopyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy Canonical Recap Link</DialogTitle>
            <DialogDescription>
              Clipboard access was unavailable or canceled. Copy this canonical public recap URL manually:
            </DialogDescription>
          </DialogHeader>
          <Stack gap="sm">
            <Input
              readOnly
              value={resolvedShareUrl}
              aria-label="Canonical recap URL"
              onFocus={(event) => event.currentTarget.select()}
            />
          </Stack>
        </DialogContent>
      </Dialog>
    </Stack>
  )
}
