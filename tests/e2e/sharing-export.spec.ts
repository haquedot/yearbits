import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile-min-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 780 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "short-landscape", width: 740, height: 320 },
] as const

test.describe("Phase 04 Summary, Sharing & PNG Export", () => {
  test("summary route redirects canonically, renders result modal layout, and serves valid 1080x1080 PNG export", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000)
    // Canonical uppercase redirect on /summary
    await page.goto("/github/Torvalds/2025/summary")
    await expect(page).toHaveURL(/\/github\/torvalds\/2025\/summary$/)
    await expect(
      page.getByRole("heading", { level: 1, name: "Your 2025 Yearbits", exact: true })
    ).toBeVisible({ timeout: 45_000 })
    await expect(
      page.getByRole("heading", { level: 2, name: /Linus Torvalds/i })
    ).toBeVisible({ timeout: 15_000 })

    // Core 5 KPI tiles, heatmap, and expandable monthly chart + data table work cleanly
    await expect(page.getByText("Contributions", { exact: true })).toBeVisible()
    await expect(page.getByText("Commits", { exact: true })).toBeVisible()
    await expect(page.getByText("Pull Requests", { exact: true })).toBeVisible()
    await expect(page.getByText("Active Days", { exact: true })).toBeVisible()
    await expect(page.getByRole("grid")).toBeVisible()

    await page
      .getByRole("button", { name: /Monthly Chart & Data Table/i })
      .click()
    await page.getByRole("button", { name: "Show data table", exact: true }).click()
    await expect(
      page.getByRole("table").filter({
        has: page.getByRole("columnheader", { name: "Month (UTC)" }),
      })
    ).toBeVisible()

    await expect(page.getByRole("heading", { name: "GitHub Insights" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Collaboration Insights" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Top 5 Repositories" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Coding Habits" })).toBeVisible()

    const timezone = page.getByRole("combobox", { name: "Commit time zone" })
    await timezone.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("option", { name: "UTC", exact: true })).toBeVisible()
    await page.getByRole("option", { name: "America/New_York", exact: true }).click()
    await expect(
      page.getByRole("table", { name: "Accessible commits by day and hour in America/New_York" })
    ).toBeVisible()
    await expect(page.getByRole("grid")).toBeVisible()

    // Primary export, video export & replay actions match result design
    await expect(
      page.getByRole("button", { name: /Download Your Yearbits/i })
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Download Video" })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: /@haquedot/i })
    ).toHaveAttribute("href", "https://github.com/haquedot")
    await expect(
      page.getByRole("link", { name: /Replay Story/i })
    ).toHaveAttribute("href", "/github/torvalds/2025")

    // Share modal opens with X/LinkedIn/WhatsApp/Instagram buttons and template URL
    await page.getByRole("button", { name: /^Share$/i }).click()
    await expect(
      page.getByRole("heading", { name: /Share Your 2025 Yearbits/i })
    ).toBeVisible()
    await expect(page.getByRole("button", { name: /Share on X/i })).toBeVisible()
    await expect(
      page.getByRole("button", { name: /Share on LinkedIn/i })
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: /Share on WhatsApp/i })
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: /Share on Instagram/i })
    ).toBeVisible()
    await expect(page.getByLabel("Share message template")).toHaveValue(
      /check your own at .*\/github\/torvalds/i
    )
    await page.keyboard.press("Escape")

    // Verify direct PNG export endpoint returns real image/png with PNG header & 1080x1080 dimensions
    const pngRes = await request.get(
      "/api/v1/export/github/torvalds/2025?format=png&size=square"
    )
    expect(pngRes.status()).toBe(200)
    expect(pngRes.headers()["content-type"]).toBe("image/png")
    const pngBytes = await pngRes.body()
    expect(Array.from(pngBytes.subarray(0, 8))).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ])
    expect(pngBytes.readUInt32BE(16)).toBe(1080)
    expect(pngBytes.readUInt32BE(20)).toBe(1080)

    // Methodology & legal pages render cleanly
    await page.goto("/about")
    await expect(
      page.getByRole("heading", { level: 1, name: /How Yearbits Measures Your Year/i })
    ).toBeVisible()
    await page.goto("/privacy")
    await expect(
      page.getByRole("heading", { level: 1, name: /Public Data & Minimal Retention/i })
    ).toBeVisible()
    await page.goto("/terms")
    await expect(
      page.getByRole("heading", { level: 1, name: /Terms of Service & Fair Use/i })
    ).toBeVisible()
  })

  for (const viewport of VIEWPORTS) {
    test(`summary page has zero horizontal overflow at ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      })
      await page.goto("/github/torvalds/2025/summary")
      await expect(page.getByRole("heading", { name: "GitHub Insights" })).toBeVisible({ timeout: 15_000 })
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      )
      expect(overflow).toBe(false)
    })
  }

  test("summary page passes WCAG 2.2 AA axe scan in light theme only", async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.goto("/github/torvalds/2025/summary")
    await expect(
      page.getByRole("heading", { name: "GitHub Insights" })
    ).toBeVisible({ timeout: 15_000 })

    const lightScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(lightScan.violations).toEqual([])

    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })
    await page.keyboard.press("d")
    await expect(page.locator("html")).not.toHaveClass(/dark/)
  })

  test("Download Video starts the animated portrait render and downloads automatically", async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.route("**/api/v1/export/video", async (route) => {
      expect(route.request().postDataJSON()).toMatchObject({
        aspect: "portrait", resolution: "1080p", duration: "full", motion: "animated", includePrivate: false,
      })
      await route.fulfill({ status: 202, json: { id: "public-job", status: "queued", progress: 0, expiresAt: null } })
    })
    await page.route("**/api/v1/export/video/public-job", (route) =>
      route.fulfill({ json: { id: "public-job", status: "ready", progress: 100, expiresAt: Date.now() + 60_000 } })
    )
    await page.route("**/api/v1/export/video/public-job?download=1", (route) =>
      route.fulfill({
        headers: { "Content-Type": "video/mp4", "Content-Disposition": 'attachment; filename="yearbits.mp4"' },
        body: Buffer.from("fixture"),
      })
    )
    await page.goto("/github/torvalds/2025/summary", { waitUntil: "networkidle" })
    const trigger = page.getByRole("button", { name: "Download Video" })
    await expect(trigger).toBeVisible({ timeout: 25_000 })
    const [download] = await Promise.all([page.waitForEvent("download"), trigger.click()])
    expect(new URL(download.url()).pathname).toBe("/api/v1/export/video/public-job")
    expect(new URL(download.url()).searchParams.get("download")).toBe("1")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByRole("link", { name: "Download MP4" })).toBeVisible()
  })
})
