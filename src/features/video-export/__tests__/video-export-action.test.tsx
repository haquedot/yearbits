import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { VideoExportAction } from "@/features/video-export/components/VideoExportAction"

function jobResponse(status: string, progress = 0) {
  return Response.json({
    id: "job-123", status, progress,
    expiresAt: status === "ready" ? Date.now() + 60_000 : null,
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("VideoExportAction", () => {
  it("starts a full animated portrait render with owner totals and downloads when ready", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jobResponse("queued"))
      .mockResolvedValueOnce(jobResponse("ready", 100))
    vi.stubGlobal("fetch", fetchMock)
    const start = vi.fn()
    const autoDownload = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    render(<VideoExportAction username="octocat" year={2025} canIncludePrivate onStart={start} />)

    const button = screen.getByRole("button", { name: "Download Video" })
    expect(button).toHaveAccessibleDescription("Your video includes private contribution totals.")
    fireEvent.click(button)
    expect(start).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/export/video")
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toMatchObject({
      username: "octocat", year: 2025, aspect: "portrait", resolution: "1080p",
      duration: "full", motion: "animated", includePrivate: true,
      audio: { music: true, ambience: true, effects: true },
    })
    const fallback = await screen.findByRole("link", { name: "Download MP4" }, { timeout: 8000 })
    expect(fallback).toHaveAttribute("href", "/api/v1/export/video/job-123?download=1")
    expect(autoDownload).toHaveBeenCalledOnce()
  }, 12_000)

  it("keeps visitor exports public and lets visitors retry or cancel", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: { message: "The video renderer is unavailable." } }, { status: 503 }))
      .mockResolvedValueOnce(jobResponse("rendering", 35))
      .mockResolvedValueOnce(jobResponse("cancelled", 35))
    vi.stubGlobal("fetch", fetchMock)
    render(<VideoExportAction username="octocat" year={2025} canIncludePrivate={false} />)

    fireEvent.click(screen.getByRole("button", { name: "Download Video" }))
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).includePrivate).toBe(false)
    await screen.findByText("The video renderer is unavailable.")
    fireEvent.click(screen.getByRole("button", { name: "Retry Video Download" }))
    fireEvent.click(await screen.findByRole("button", { name: "Cancel render" }))
    expect(await screen.findByText("Video render canceled.")).toBeInTheDocument()
  })
})
