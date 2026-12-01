import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile-min-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 780 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "short-landscape-667x375", width: 667, height: 375 },
] as const

test.describe("Yearbits Landing & Platform Shell Accessibility", () => {
  test("renders landing hero, validation errors, sample story modal, and platform routes", async ({
    page,
  }) => {
    await page.goto("/")

    await expect(page).toHaveTitle(/Yearbits/)
    await expect(
      page.getByRole("heading", { level: 1, name: /Your GitHub, bit by bit/i })
    ).toBeVisible()

    // Platform cards distinguish enabled GitHub from coming-soon platforms
    await expect(page.getByText("Enabled").first()).toBeVisible()
    await expect(page.getByText("Coming Soon").first()).toBeVisible()

    // Client-side validation rejects repository URLs cleanly
    await page
      .getByLabel(/GitHub username or profile URL/i)
      .fill("https://github.com/octocat/Spoon-Knife")
    await page.getByRole("button", { name: /Yearbits/i }).click()
    await expect(page.getByText(/not a repository or subpath/i)).toBeVisible()

    // Sample story dialog opens, steps through scenes, and closes on Escape
    await page.getByRole("button", { name: /Launch Sample Story/i }).click()
    await expect(
      page.getByText(/Sample Demo Showcase/i)
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByText(/Sample Demo Showcase/i)).not.toBeVisible()

    // Coming soon platform route shows honest status with no crash
    await page.goto("/leetcode")
    await expect(
      page.getByRole("heading", { level: 1, name: /LeetCode Yearbits/i })
    ).toBeVisible()
    await expect(page.getByText("Coming Soon", { exact: true })).toBeVisible()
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

    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    const activeTag = await page.evaluate(
      () => document.activeElement?.tagName ?? ""
    )
    expect(["A", "BUTTON", "INPUT"]).toContain(activeTag)

    const lightResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(lightResults.violations).toEqual([])

    await page.getByRole("button", { name: /Switch to dark theme/i }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)

    const darkResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(darkResults.violations).toEqual([])
  })
})
