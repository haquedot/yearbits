import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { VideoExportAction } from "@/features/video-export/components/VideoExportAction"
import { SAMPLE_DEMO_RECAP } from "@/features/wrapped/fixtures/sample-recap"

const { record } = vi.hoisted(() => ({ record: vi.fn() }))
vi.mock("@/features/video-export/client/render-browser-video", () => ({ renderBrowserVideo: record }))

beforeEach(() => {
  record.mockReset()
  vi.stubGlobal("MediaRecorder", class {})
  vi.stubGlobal("AudioContext", class {
    state = "running"
    resume = vi.fn().mockResolvedValue(undefined)
    close = vi.fn().mockResolvedValue(undefined)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("VideoExportAction", () => {
  it("records the authorized recap in the browser and saves its exact output", async () => {
    const recap = {
      ...SAMPLE_DEMO_RECAP,
      insights: { overview: {
        totalContributions: 1482, publicContributions: 1152, privateContributions: 330,
        privateScopeIncluded: true, commitContributions: 710, independentlyRetrievedCommits: null,
        pullRequestContributions: 31, issueContributions: 8, pullRequestReviewContributions: 9,
        repositoriesCreated: 5, activeDays: 224, inactiveDays: 141, longestStreak: 17,
        currentStreak: 1, consistencyPercent: null, averagePerActiveDay: null,
        mostActiveDate: null, mostActiveMonth: null, mostActiveWeekday: null,
        coverage: {
          status: "complete" as const, source: "GitHub", reportingPeriod: SAMPLE_DEMO_RECAP.period,
          truncated: false, explanation: "Owner aggregates", retrievedAt: SAMPLE_DEMO_RECAP.generatedAt,
        },
      } },
    }
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const start = vi.fn()
    const autoDownload = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    const clip = new Blob(["video bytes"], { type: "video/mp4" })
    record.mockResolvedValue(clip)
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:recording")
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})

    render(<VideoExportAction recap={recap} onStart={start} />)
    const button = screen.getByRole("button", { name: "Download Video" })
    expect(button).toHaveAccessibleDescription("Your video includes private contribution totals.")
    fireEvent.click(button)
    const link = await screen.findByRole("link", { name: "Save Video" })
    expect(link).toHaveAttribute("download", expect.stringMatching(/-private-totals\.mp4$/))
    expect(record.mock.calls[0][0].manifest.scope).toBe("owner-aggregate")
    expect(createObjectURL).toHaveBeenCalledWith(clip)
    expect(autoDownload).toHaveBeenCalledOnce()
    expect(start).toHaveBeenCalledOnce()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("keeps visitors public and allows failed exports to be retried and canceled", async () => {
    record.mockRejectedValueOnce(new Error("A story illustration could not load."))
      .mockImplementationOnce((_input, _audio, signal: AbortSignal) => new Promise((_resolve, reject) => {
        if (signal.aborted) reject(signal.reason)
        else signal.addEventListener("abort", () => reject(signal.reason), { once: true })
      }))

    render(<VideoExportAction recap={SAMPLE_DEMO_RECAP} />)
    fireEvent.click(screen.getByRole("button", { name: "Download Video" }))
    await screen.findByText("A story illustration could not load.")
    expect(record.mock.calls[0][0].manifest.scope).toBe("public")
    fireEvent.click(screen.getByRole("button", { name: "Retry Video Download" }))
    fireEvent.click(await screen.findByRole("button", { name: "Cancel recording" }))
    expect(await screen.findByText("Video recording canceled.")).toBeInTheDocument()
  })
})
