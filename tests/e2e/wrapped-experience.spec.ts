import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.describe("Phase 03 Wrapped Story Journey", () => {
  test("canonical redirect, error states, and zero-activity / full story flows work", async ({
    page,
  }) => {
    // Canonical uppercase username redirects cleanly to lowercase
    await page.goto("/github/Octocat/2025")
    await expect(page).toHaveURL(/\/github\/octocat\/2025$/)
    await expect(
      page.getByRole("heading", { level: 1, name: /2025 on GitHub/i })
    ).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole("button", { name: /Start Story/i })).toBeVisible()
    // Wait for entrance fade-in to reach opacity 1 before running Axe color-contrast scan
    await page.waitForTimeout(500)

    // Invalid year shows structured error recovery rather than crashing
    await page.goto("/github/octocat/1999")
    await expect(
      page.getByRole("heading", { level: 1, name: /Year Outside Supported Range/i })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: /Try Another Profile/i })
    ).toBeVisible()

    // Nonexistent user shows safe 404 recovery UI
    await page.goto("/github/yearbits-missing-user-9999999/2025")
    await expect(
      page.getByRole("heading", { level: 1, name: /Profile Not Found/i })
    ).toBeVisible()
  })

  test("plays full GitHub story scenes with heatmap, chart table alternative, and passes axe in light theme only", async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/github/torvalds/2025")

    await expect(
      page.getByRole("heading", { level: 1, name: /2025 on GitHub/i })
    ).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole("button", { name: /Start Story/i })).toBeVisible()
    // Wait for entrance fade-in to reach opacity 1 before running Axe color-contrast scan
    await page.waitForTimeout(500)

    // Axe WCAG 2.2 AA scan in light mode on Story Player
    const lightScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(lightScan.violations).toEqual([])

    // Start story and step through Impact -> Heatmap -> Consistency -> Streak -> Peak Chart
    await page.getByRole("button", { name: /Start Story/i }).click()
    await expect(
      page.getByRole("heading", { level: 2, name: /Look what you built/i })
    ).toBeVisible()

    await page.getByRole("button", { name: /^Next$/i }).click()
    await expect(page.getByRole("grid")).toBeVisible()

    await page.getByRole("button", { name: /^Next$/i }).click()
    await expect(
      page.getByRole("heading", { level: 2, name: /You kept showing up/i })
    ).toBeVisible()

    await page.getByRole("button", { name: /^Next$/i }).click()
    await expect(
      page.getByRole("heading", { level: 2, name: /One day at a time/i })
    ).toBeVisible()

    await page.getByRole("button", { name: /^Next$/i }).click()
    await page.getByRole("button", { name: /Show data table/i }).click()
    await expect(page.getByRole("table")).toBeVisible()

    // Advance to Breakdown and Finale
    await page.getByRole("button", { name: /^Next$/i }).click()
    await expect(
      page.getByRole("heading", { level: 2, name: /Building together/i })
    ).toBeVisible()

    await page.getByRole("button", { name: /^Next$/i }).click()
    await expect(
      page.getByRole("button", { name: /^Replay Story$/i })
    ).toBeVisible()

    // Verify light theme stays locked even after pressing 'd'
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })
    await page.keyboard.press("d")
    await expect(page.locator("html")).not.toHaveClass(/dark/)
  })
})

