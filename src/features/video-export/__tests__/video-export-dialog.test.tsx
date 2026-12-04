import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { VideoExportDialog } from "@/features/video-export/components/VideoExportDialog"

describe("VideoExportDialog", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("displays year, resolution, audio toggles, optional private consent, and transitions from render submit to ready download link", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "job-123",
            status: "queued",
            progress: 0,
            expiresAt: null,
          }),
          { status: 202, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "job-123",
            status: "ready",
            progress: 100,
            expiresAt: Date.now() + 15 * 60 * 1000,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    vi.stubGlobal("fetch", fetchMock)

    const onOpen = vi.fn()
    render(
      <VideoExportDialog
        username="octocat"
        year={2025}
        canIncludePrivate={true}
        onOpen={onOpen}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Download Video/i }))
    expect(onOpen).toHaveBeenCalledTimes(1)

    expect(
      await screen.findByRole("heading", { name: "Download your Yearbits video" })
    ).toBeInTheDocument()
    expect(screen.getByText("2025 (UTC)")).toBeInTheDocument()
    expect(screen.getAllByText("1080 × 1920").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("~73s full story")).toBeInTheDocument()
    expect(
      screen.getByAltText(/Illustrated developer sitting with laptop/i)
    ).toBeInTheDocument()

    // Opt in to private stats and toggle audio off/on before rendering
    fireEvent.click(
      screen.getByRole("button", { name: "Include private contribution totals" })
    )
    fireEvent.click(screen.getByRole("button", { name: "Music" }))
    fireEvent.click(screen.getByRole("button", { name: "Render MP4" }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/export/video",
        expect.objectContaining({ method: "POST" })
      )
    })

    const postedBody = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)
    )
    expect(postedBody).toMatchObject({
      username: "octocat",
      year: 2025,
      aspect: "portrait",
      resolution: "1080p",
      duration: "full",
      motion: "scenes",
      includePrivate: true,
      audio: { music: false, ambience: true, effects: true },
    })

    const downloadLink = await screen.findByRole(
      "link",
      { name: /Download MP4/i },
      { timeout: 5000 }
    )
    expect(downloadLink).toHaveAttribute(
      "href",
      "/api/v1/export/video/job-123?download=1"
    )
  })

  it("omits private consent when unavailable and supports cancelling an active job or retrying on error", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: "The video renderer is unavailable on this deployment." },
          }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "job-cancel",
            status: "rendering",
            progress: 35,
            expiresAt: null,
          }),
          { status: 202, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "job-cancel",
            status: "cancelled",
            progress: 35,
            expiresAt: Date.now() + 60_000,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    vi.stubGlobal("fetch", fetchMock)

    render(
      <VideoExportDialog
        username="octocat"
        year={2025}
        canIncludePrivate={false}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Download Video/i }))
    expect(
      screen.queryByRole("button", { name: "Include private contribution totals" })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Render MP4" }))
    expect(
      await screen.findByText(
        "The video renderer is unavailable on this deployment."
      )
    ).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole("combobox", { name: "Motion" }))
    await user.click(await screen.findByRole("option", { name: "Full animation" }))
    expect(await screen.findByText(/renders every moment/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Retry render" }))
    const cancelBtn = await screen.findByRole("button", {
      name: "Cancel render",
    })
    expect(JSON.parse(String((fetchMock.mock.calls[1]?.[1] as RequestInit).body))).toMatchObject({
      motion: "animated",
    })
    fireEvent.click(cancelBtn)

    expect(
      await screen.findByText("Video render canceled.")
    ).toBeInTheDocument()
  })
})

