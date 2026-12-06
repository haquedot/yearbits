import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { readFile } from "node:fs/promises"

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
    test.setTimeout(120_000)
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

    // Exercise the native download with the real response above, without
    // rendering the same postcard twice in a single browser test.
    await page.route("**/api/v1/export/github/torvalds/2025?*", async (route) => {
      expect(route.request().method()).toBe("GET")
      await route.fulfill({ status: 200, contentType: "image/png", body: pngBytes })
    })
    const previewTrigger = page.getByRole("button", { name: "Preview PNG" })
    await previewTrigger.click()
    const preview = page.getByRole("dialog", { name: "PNG preview" })
    const image = preview.getByRole("img", { name: /Yearbits export/ })
    await expect(image).toBeVisible({ timeout: 45_000 })
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBe(1080)
    const viewport = page.viewportSize()
    for (const { width, height } of VIEWPORTS) {
      await page.setViewportSize({ width, height })
      await expect.poll(() => preview.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
    }
    if (viewport) await page.setViewportSize(viewport)
    const previewAxe = await new AxeBuilder({ page }).include('[role="dialog"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
    expect(previewAxe.violations).toEqual([])
    const downloadEvent = page.waitForEvent("download")
    await preview.getByRole("button", { name: "Download PNG" }).click()
    const download = await downloadEvent
    expect(download.suggestedFilename()).toMatch(/torvalds-2025\.png$/)
    expect(await readFile(await download.path())).toEqual(pngBytes)
    await expect(preview).toBeHidden()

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

  test("Download Video records a moving portrait with audio without the video API", async ({ page }, testInfo) => {
    test.setTimeout(180_000)
    const serverRequests: string[] = []
    await page.route("**/api/v1/export/video**", (route) => {
      serverRequests.push(route.request().url())
      return route.fulfill({ status: 503, json: { error: { message: "Renderer unavailable" } } })
    })
    await page.goto("/github/torvalds/2025/summary")
    const trigger = page.getByRole("button", { name: "Download Video" })
    await expect(trigger).toBeVisible({ timeout: 45_000 })
    const pendingDownload = page.waitForEvent("download", { timeout: 135_000 })
    await trigger.click()
    await expect(page.getByRole("progressbar", { name: "Video recording progress" })).toBeVisible({ timeout: 30_000 })
    const download = await pendingDownload
    expect(download.url()).toMatch(/^blob:/)
    expect(download.suggestedFilename()).toMatch(/torvalds-2025\.(mp4|webm)$/)
    expect(serverRequests).toEqual([])
    const savedPath = testInfo.outputPath(download.suggestedFilename())
    await download.saveAs(savedPath)
    expect((await readFile(savedPath)).byteLength).toBeGreaterThan(100_000)
    const details = await page.getByRole("link", { name: "Save Video" }).evaluate(async (link) => {
      const video = document.createElement("video")
      video.preload = "auto"
      video.src = (link as HTMLAnchorElement).href
      await new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve()
        video.onerror = () => reject(new Error("The downloaded file could not be decoded"))
      })
      const canvas = document.createElement("canvas")
      canvas.width = 108
      canvas.height = 192
      const context = canvas.getContext("2d")!
      context.drawImage(video, 0, 0, 108, 192)
      const first = context.getImageData(8, 34, 92, 48).data
      const seeked = new Promise<void>((resolve) => { video.onseeked = () => resolve() })
      video.currentTime = 2
      await seeked
      context.drawImage(video, 0, 0, 108, 192)
      const next = context.getImageData(8, 34, 92, 48).data
      return { width: video.videoWidth, height: video.videoHeight,
        changed: first.some((value, index) => Math.abs(value - next[index]) > 10) }
    })
    expect(details).toEqual({ width: 1080, height: 1920, changed: true })
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })
})
