import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile-min-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 780 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const

test.describe("Phase 04 Summary, Sharing & PNG Export", () => {
  test("summary route redirects canonically, matches story metrics, and serves valid 1080x1080 PNG export", async ({
    page,
    request,
  }) => {
    // Canonical uppercase redirect on /summary
    await page.goto("/github/Torvalds/2025/summary")
    await expect(page).toHaveURL(/\/github\/torvalds\/2025\/summary$/)
    await expect(
      page.getByRole("heading", { level: 1, name: /Linus Torvalds/i })
    ).toBeVisible()

    // Core KPI overview + heatmap + chart table fallback work cleanly
    await expect(page.getByRole("heading", { name: "Annual Overview" })).toBeVisible()
    await expect(page.getByRole("grid")).toBeVisible()
    await page.getByRole("button", { name: /Show data table/i }).click()
    await expect(page.getByRole("table")).toBeVisible()

    // Replay story navigation works cleanly back to story player
    await expect(
      page.getByRole("link", { name: /Replay Story/i })
    ).toHaveAttribute("href", "/github/torvalds/2025")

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
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      )
      expect(overflow).toBe(false)
    })
  }

  test("summary page passes WCAG 2.2 AA axe scan in light and dark themes", async ({
    page,
  }) => {
    await page.goto("/github/torvalds/2025/summary")

    const lightScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(lightScan.violations).toEqual([])

    await page.getByRole("button", { name: /Switch to dark theme/i }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)

    const darkScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(darkScan.violations).toEqual([])
  })
})

