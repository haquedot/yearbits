import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { alt, src } = props
    return (
      <span
        role="img"
        aria-label={String(alt ?? "")}
        data-src={String(src ?? "")}
      />
    )
  },
}))

import { MotionProvider } from "@/components/providers/motion-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { StoryPlayer } from "@/features/story-player"
import { recapSchema } from "@/features/wrapped"

// Fake provider recap fixture (non-GitHub) proving strict provider neutrality (V03-07)
const FAKE_LEETCODE_RECAP = recapSchema.parse({
  schemaVersion: 1,
  algorithmVersion: "test-1.0.0",
  platform: "leetcode",
  profile: {
    id: "fake-lc-1",
    username: "algo-explorer",
    displayName: "Algo Explorer",
    profileUrl: "https://example.com/u/algo-explorer",
  },
  period: {
    year: 2025,
    start: "2025-01-01T00:00:00.000Z",
    endExclusive: "2026-01-01T00:00:00.000Z",
    asOf: "2026-01-01T00:00:00.000Z",
    timezone: "UTC",
    isYearToDate: false,
  },
  coverage: "partial",
  generatedAt: "2026-01-02T00:00:00.000Z",
  metrics: [
    {
      id: "solved-total",
      label: "Accepted problems",
      value: 214,
      unit: "problems",
      coverage: "partial",
      source: "Fake provider fixture",
      definition: "Total accepted submissions in sample period.",
    },
    {
      id: "longest-streak",
      label: "Longest run",
      value: 19,
      unit: "days",
      coverage: "partial",
      source: "Fake provider fixture",
      definition: "Longest unbroken run of active days.",
    },
  ],
  series: {
    daily: {
      label: "Daily accepted solves",
      points: [
        { x: "2025-01-01", y: 3, level: 2 },
        { x: "2025-01-02", y: 0, level: 0 },
        { x: "2025-01-03", y: null, level: "unknown" },
        { x: "2025-01-04", y: null, level: "future" },
      ],
    },
    monthly: {
      label: "Monthly solves",
      points: [
        { x: "Jan", y: 34 },
        { x: "Feb", y: 52 },
      ],
    },
  },
  scenes: [
    {
      id: "welcome",
      kind: "hero",
      title: "Algo Explorer's 2025",
      subtitle: "Partial Coverage",
      badge: "Fake Provider Story",
    },
    {
      id: "metric-impact",
      kind: "metric",
      title: "Problems Solved",
      metricIds: ["solved-total"],
    },
    {
      id: "heatmap-daily",
      kind: "heatmap",
      title: "Daily Solves Grid",
      seriesId: "daily",
      metricIds: ["solved-total"],
    },
    {
      id: "chart-monthly",
      kind: "chart",
      title: "Monthly Rhythm",
      seriesId: "monthly",
      chartType: "bar",
    },
    {
      id: "message-empty",
      kind: "message",
      title: "Partial Data Note",
      description: "Some mid-year days could not be retrieved.",
      tone: "warning",
    },
    {
      id: "finale",
      kind: "summary",
      title: "Summary Finale",
      metricIds: ["solved-total", "longest-streak"],
    },
  ],
  warnings: ["Partial coverage notice in fixture."],
})

describe("StoryPlayer provider-neutral contract integration", () => {
  it("renders a fake non-GitHub provider Recap across all scenes, keyboard controls, and accessible chart table fallback", async () => {
    render(
      <MotionProvider>
        <TooltipProvider>
          <StoryPlayer recap={FAKE_LEETCODE_RECAP} />
        </TooltipProvider>
      </MotionProvider>
    )

    // Welcome hero scene renders first
    expect(
      screen.getByRole("heading", { level: 1, name: "Algo Explorer's 2025" })
    ).toBeInTheDocument()
    expect(screen.getByText(/Partial coverage notice/i)).toBeInTheDocument()

    // Click Start Story -> moves to metric scene (waits for 250ms exit transition)
    fireEvent.click(screen.getByRole("button", { name: /Start Story/i }))
    expect(
      await screen.findByRole("heading", { level: 2, name: "Problems Solved" })
    ).toBeInTheDocument()

    // Pause autoplay so slow dynamic chart loading in JSDOM never races manual stepping
    const pauseButton = screen.getByRole("button", {
      name: /Pause story autoplay/i,
    })
    fireEvent.click(pauseButton)
    expect(
      screen.getByRole("button", { name: /Play story autoplay/i })
    ).toBeInTheDocument()

    // Keyboard ArrowRight -> moves to heatmap scene with unknown & future points
    fireEvent.keyDown(window, { key: "ArrowRight" })
    expect(
      await screen.findByRole("heading", { level: 2, name: "Daily Solves Grid" })
    ).toBeInTheDocument()
    expect(screen.getByRole("grid")).toBeInTheDocument()

    // ArrowRight -> chart scene, toggle accessible data table fallback
    fireEvent.keyDown(window, { key: "ArrowRight" })
    expect(
      await screen.findByRole("heading", { level: 2, name: "Monthly Rhythm" })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Show data table/i }))
    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("Feb")).toBeInTheDocument()
    expect(screen.getByText("52")).toBeInTheDocument()

    // Next -> message scene -> Next -> Finale summary without nonfunctional export/share buttons
    fireEvent.keyDown(window, { key: "ArrowRight" })
    expect(
      await screen.findByRole("heading", { level: 2, name: "Partial Data Note" })
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: "ArrowRight" })
    expect(
      await screen.findByRole("heading", { level: 3, name: "Summary Finale" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /^Replay Story$/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Download Your Yearbits/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Copy Link/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /Full Summary/i })
    ).toHaveAttribute("href", "/leetcode/algo-explorer/2025/summary")
  }, 20_000)
})

