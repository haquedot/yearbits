"use client"

import * as React from "react"
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Share2,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Flex } from "@/components/ui/flex"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import {
  buildCanonicalExportPath,
  buildCanonicalRecapPath,
  buildSafeExportFilename,
} from "@/features/sharing/lib/canonical-url"
import type { PlatformId } from "@/features/wrapped"

export interface ShareExportActionsProps {
  platform: PlatformId
  username: string
  displayName: string
  year: number
  isYearToDate: boolean
  canonicalShareUrl?: string
  compact?: boolean
}

const subscribeEmpty = () => () => {}

export function ShareExportActions({
  platform,
  username,
  displayName,
  year,
  isYearToDate,
  canonicalShareUrl,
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

  const resolvedShareUrl = React.useMemo(() => {
    if (canonicalShareUrl) {
      return canonicalShareUrl
    }
    const relativePath = buildCanonicalRecapPath(
      platform,
      normalizedUsername,
      year
    )
    return clientOrigin ? `${clientOrigin}${relativePath}` : relativePath
  }, [canonicalShareUrl, clientOrigin, normalizedUsername, platform, year])

  const [copied, setCopied] = React.useState(false)
  const [manualCopyOpen, setManualCopyOpen] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [downloadError, setDownloadError] = React.useState<string | null>(null)

  const handleCopyLink = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== "function"
    ) {
      setManualCopyOpen(true)
      return
    }

    try {
      await navigator.clipboard.writeText(resolvedShareUrl)
      setCopied(true)
      toast.success("Canonical link copied to clipboard")
      window.setTimeout(() => {
        setCopied(false)
      }, 2200)
    } catch {
      setManualCopyOpen(true)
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
        text: `Public ${year} activity recap for @${normalizedUsername}`,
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

  const handleDownloadPng = async () => {
    if (isDownloading) {
      return
    }
    setIsDownloading(true)
    setDownloadError(null)

    try {
      const response = await fetch(exportUrl, {
        method: "GET",
        headers: { Accept: "image/png" },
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
        setDownloadError(message)
        toast.error(message)
        return
      }

      const blob = await response.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const anchor = document.createElement("a")
      anchor.href = objectUrl
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.URL.revokeObjectURL(objectUrl)
      toast.success(`Downloaded ${filename}`)
    } catch {
      const fallback = "Network interruption while downloading PNG. Please retry."
      setDownloadError(fallback)
      toast.error(fallback)
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Stack gap="sm">
      <Flex
        gap="sm"
        justify={compact ? "center" : "start"}
        wrap="wrap"
        align="center"
      >
        <Button
          type="button"
          variant="default"
          size="default"
          disabled={isDownloading}
          onClick={handleDownloadPng}
          className="gap-2 rounded-full px-5"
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
            {isDownloading ? "Preparing PNG..." : "Download Your Yearbits"}
          </Text>
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="default"
          onClick={handleCopyLink}
          className="gap-2 rounded-full px-4"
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

        {canNativeShare && (
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={handleNativeShare}
            className="gap-2 rounded-full px-4"
          >
            <Share2 className="size-4" aria-hidden="true" />
            <Text as="span" size="sm" weight="semibold">
              Share
            </Text>
          </Button>
        )}
      </Flex>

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

