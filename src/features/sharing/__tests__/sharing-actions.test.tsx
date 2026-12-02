import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { TooltipProvider } from "@/components/ui/tooltip"
import {
  buildCanonicalExportPath,
  buildCanonicalRecapPath,
  buildCanonicalShareUrl,
  buildCanonicalSummaryPath,
  buildSafeExportFilename,
  ShareExportActions,
} from "@/features/sharing"

describe("Canonical URL helpers", () => {
  it("builds normalized public URLs and safe export filenames", () => {
    expect(buildCanonicalRecapPath("github", "octocat", 2025)).toBe(
      "/github/octocat/2025"
    )
    expect(buildCanonicalSummaryPath("github", "octocat", 2025)).toBe(
      "/github/octocat/2025/summary"
    )
    expect(buildCanonicalExportPath("github", "octocat", 2025, "square")).toBe(
      "/api/v1/export/github/octocat/2025?format=png&size=square"
    )
    expect(
      buildCanonicalShareUrl("github", "octocat", 2025, "https://yearbits.dev/")
    ).toBe("https://yearbits.dev/github/octocat/2025")
    expect(buildSafeExportFilename("github", "../Octocat?bad", 2025)).toBe(
      "yearbits-github-octocat-bad-2025.png"
    )
  })
})

describe("ShareExportActions", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("copies canonical link when Clipboard API succeeds and opens manual dialog fallback on denial", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    })

    render(
      <TooltipProvider>
        <ShareExportActions
          platform="github"
          username="Octocat"
          displayName="The Octocat"
          year={2025}
          isYearToDate={false}
          canonicalShareUrl="https://yearbits.dev/github/octocat/2025"
        />
      </TooltipProvider>
    )

    fireEvent.click(screen.getByRole("button", { name: /Copy Link/i }))
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        "https://yearbits.dev/github/octocat/2025"
      )
    })
    expect(await screen.findByText(/Link Copied/i)).toBeInTheDocument()

    // Simulate denied clipboard permission -> manual dialog fallback appears without false success
    writeTextMock.mockRejectedValueOnce(new Error("Permission denied"))
    fireEvent.click(screen.getByRole("button", { name: /Link Copied|Copy Link/i }))
    expect(
      await screen.findByRole("heading", { name: /Copy Canonical Recap Link/i })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Canonical recap URL")).toHaveValue(
      "https://yearbits.dev/github/octocat/2025"
    )
  })

  it("opens social share modal with custom APP_URL template, handles native share AbortError quietly, and recovers from PNG errors", async () => {
    const shareMock = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("Canceled", "AbortError"))
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: shareMock,
    })

    const windowOpenSpy = vi.spyOn(window, "open").mockImplementation(() => null)

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "RATE_LIMITED",
              message: "Too many image export requests.",
              retryAfterSeconds: 45,
            },
          }),
          {
            status: 429,
            headers: { "Content-Type": "application/json" },
          }
        )
      )
    )

    render(
      <TooltipProvider>
        <ShareExportActions
          platform="github"
          username="octocat"
          displayName="The Octocat"
          year={2025}
          isYearToDate={false}
          appBaseUrl="https://yearbits.dev/"
          canonicalShareUrl="https://yearbits.dev/github/octocat/2025"
        />
      </TooltipProvider>
    )

    fireEvent.click(screen.getByRole("button", { name: /^Share$/i }))

    expect(
      await screen.findByRole("heading", { name: /Share Your 2025 Yearbits/i })
    ).toBeInTheDocument()
    const templateField = screen.getByLabelText("Share message template")
    expect(templateField).toHaveValue(
      "Explore The Octocat's 2025 Yearbits (@octocat) — check your own at https://yearbits.dev/github/octocat"
    )

    expect(screen.getByRole("button", { name: /Share on X/i })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Share on LinkedIn/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Share on WhatsApp/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Share on Instagram/i })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Share on X/i }))
    expect(windowOpenSpy).toHaveBeenCalledWith(
      expect.stringContaining("https%3A%2F%2Fyearbits.dev%2Fgithub%2Foctocat"),
      "_blank",
      "noopener,noreferrer"
    )

    fireEvent.click(screen.getByRole("button", { name: /Open device share sheet/i }))
    await waitFor(() => {
      expect(shareMock).toHaveBeenCalledTimes(1)
    })
    // Cancellation should not trigger manual copy dialog
    expect(
      screen.queryByRole("heading", { name: /Copy Canonical Recap Link/i })
    ).not.toBeInTheDocument()

    // Close modal via Escape key before testing PNG error recovery
    fireEvent.keyDown(document, { key: "Escape" })

    fireEvent.click(screen.getByRole("button", { name: /Download Your Yearbits/i }))
    expect(await screen.findByText(/PNG export failed/i)).toBeInTheDocument()
    expect(
      screen.getByText(/Too many image export requests/i)
    ).toBeInTheDocument()
  })
})

