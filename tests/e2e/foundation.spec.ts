import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile-min-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 780 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "short-landscape-667x375", width: 667, height: 375 },
] as const

test.describe("Yearbits Hero-Only Landing & Platform Accessibility", () => {
  test("renders hero-only landing page with living SVG background, validation, and platform routes", async ({
    page,
  }) => {
    await page.goto("/")

    await expect(page).toHaveTitle(/Yearbits/)
    await expect(
      page.getByRole("heading", { level: 1, name: /Your GitHub,\s*bit by bit/i })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Merajul Haque", exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: /Merajul Haque on GitHub/i })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: /Merajul Haque on LinkedIn/i })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: /Merajul Haque on X/i })
    ).toBeVisible()

    // OpenGraph preview metadata includes compressed /assets/og/yearbits-og.jpg
    const ogImage = page.locator('meta[property="og:image"]')
    await expect(ogImage).toHaveAttribute("content", /\/assets\/og\/yearbits-og\.jpg$/)

    // Hero artwork is loaded on desktop viewport
    await expect(
      page.getByRole("img", {
        name: /Yearbits illustrated pixel-art developer landscape/i,
      })
    ).toBeVisible()

    // Living world interactive hotspots (tree, grass, flowers) respond to hover/touch
    const desktopOverlay = page.locator("svg[viewBox='0 0 1672 941']")
    await expect(desktopOverlay.locator('[data-living="tree"]')).toBeVisible()
    const firstGrass = desktopOverlay.locator('[data-living="grass"]').nth(2)
    await firstGrass.hover({ force: true })
    await expect(firstGrass).toHaveAttribute("data-touched", "true")
    const firstFlower = desktopOverlay.locator('[data-living="flower"]').first()
    await firstFlower.hover({ force: true })
    await expect(firstFlower).toHaveAttribute("data-touched", "true")

    // Landing page has ONLY the hero section (no navbar, no lower sections, no footer)
    await expect(
      page.getByRole("heading", { name: /Preview the Interactive Story Player/i })
    ).not.toBeVisible()
    await expect(page.locator("header")).toHaveCount(0)
    await expect(page.locator("footer")).toHaveCount(0)

    // Client-side validation rejects repository URLs cleanly
    await page
      .getByLabel(/GitHub username or profile URL/i)
      .fill("https://github.com/octocat/Spoon-Knife")
    await page.getByRole("button", { name: /Yearbits/i }).click()
    await expect(page.getByText(/not a repository or subpath/i)).toBeVisible()

    // /github platform page shows live environment, Private Contributions option, and zero horizontal overflow
    await page.goto("/github")
    await expect(
      page.getByRole("heading", { level: 1, name: /GitHub Year in Review/i })
    ).toBeVisible()
    await expect(
      page.getByText(/Include Private Contributions/i)
    ).toBeVisible()
    await expect(page.getByRole("button", { name: /Switch to dark theme/i })).toHaveCount(0)

    // Coming soon platform route shows honest status, top breadcrumb, and enhanced footer (no navbar)
    await page.goto("/twitter")
    await expect(page.locator("header")).toHaveCount(0)
    await expect(page.getByRole("navigation", { name: /breadcrumb/i })).toBeVisible()
    await expect(page.locator("footer")).toBeVisible()
    await expect(
      page.getByRole("heading", { level: 1, name: /Yearbits/i })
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

  test("passes WCAG 2.2 AA axe scan in light theme only and supports keyboard focus", async ({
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

    // Light-only theme remains active even when 'd' hotkey is pressed
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })
    await page.keyboard.press("d")
    await expect(page.locator("html")).not.toHaveClass(/dark/)
  })
})
