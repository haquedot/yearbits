import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile-min-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 780 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const

test.describe("Phase 01 Foundation Shell", () => {
  test("renders Yearbits shell, tabs, dialog, and heatmap preview cleanly", async ({
    page,
  }) => {
    await page.goto("/")

    await expect(page).toHaveTitle(/Yearbits/)
    await expect(
      page.getByRole("heading", { level: 1, name: /Your GitHub, bit by bit/i })
    ).toBeVisible()

    // Platform registry shows GitHub enabled and others coming soon
    await expect(page.getByText("MVP Enabled")).toBeVisible()
    await expect(page.getByText("Coming Soon").first()).toBeVisible()

    // Switch to Heatmap Fixture tab and confirm accessible grid
    const heatmapTab = page.getByRole("tab", { name: "Heatmap Fixture" })
    await expect(async () => {
      await heatmapTab.click()
      await expect(heatmapTab).toHaveAttribute("aria-selected", "true")
    }).toPass()
    await expect(
      page.getByRole("grid", {
        name: "Two-week design system fixture heatmap",
      })
    ).toBeVisible()

    // Switch to Feedback & Dialogs tab and verify modal dialog opens and closes
    const feedbackTab = page.getByRole("tab", { name: "Feedback & Dialogs" })
    await expect(async () => {
      await feedbackTab.click()
      await expect(feedbackTab).toHaveAttribute("aria-selected", "true")
    }).toPass()
    await page.getByRole("button", { name: "Open Tactile Dialog" }).click()
    await expect(
      page.getByRole("heading", { name: "Phase 01 Accessibility Check" })
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(
      page.getByRole("heading", { name: "Phase 01 Accessibility Check" })
    ).not.toBeVisible()
  })

  for (const viewport of VIEWPORTS) {
    test(`has zero horizontal overflow at ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      })
      await page.goto("/")

      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        )
      })
      expect(overflow).toBe(false)
    })
  }

  test("passes WCAG 2.2 AA axe scan in light and dark themes and supports keyboard focus", async ({
    page,
  }) => {
    await page.goto("/")

    // Keyboard navigation reaches theme toggle
    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    const activeTag = await page.evaluate(
      () => document.activeElement?.tagName ?? ""
    )
    expect(["A", "BUTTON"]).toContain(activeTag)

    // Light theme accessibility audit
    const lightResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(lightResults.violations).toEqual([])

    // Toggle to dark mode and re-audit contrast & accessibility
    await page.getByRole("button", { name: /Switch to dark theme/i }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)

    const darkResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(darkResults.violations).toEqual([])
  })
})

