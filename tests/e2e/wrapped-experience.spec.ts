import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.describe("GitHub cinematic story", () => {
  test("unlocks audio from the centered play button and keeps the score synchronized", async ({
    page,
  }) => {
    test.setTimeout(100_000)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.addInitScript(() => {
      const measurements = { scoreOffsets: [] as number[], stops: 0 }
      Object.assign(window, { storyAudioMeasurements: measurements })
      const { start, stop } = AudioBufferSourceNode.prototype
      AudioBufferSourceNode.prototype.start = function (...args) {
        if ((this.buffer?.duration ?? 0) > 70)
          measurements.scoreOffsets.push(args[1] ?? 0)
        return Reflect.apply(start, this, args)
      }
      AudioBufferSourceNode.prototype.stop = function (...args) {
        if ((this.buffer?.duration ?? 0) > 70) measurements.stops++
        return Reflect.apply(stop, this, args)
      }
    })
    const audioRequests: string[] = []
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/audio/"))
        audioRequests.push(request.url())
    })
    const readAudio = () =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              storyAudioMeasurements: { scoreOffsets: number[]; stops: number }
            }
          ).storyAudioMeasurements
      )

    await page.goto("/github/torvalds/2025")
    await expect(
      page.getByRole("heading", { level: 1, name: "2025 on GitHub" })
    ).toBeVisible({ timeout: 60_000 })
    const sound = page.getByRole("button", { name: "Story audio" })
    await expect(sound).toHaveAttribute("aria-pressed", "false")
    await page.getByRole("button", { name: "Play story", exact: true }).click()
    await expect(page.getByRole("button", { name: "Play story", exact: true })).toHaveCount(0)
    await expect(sound).toHaveAttribute("aria-pressed", "true")
    expect(audioRequests.some((url) => url.endsWith("/garden-score.mp3"))).toBe(
      true
    )
    await expect
      .poll(async () => (await readAudio()).scoreOffsets.length)
      .toBe(1)

    await page
      .getByRole("button", { name: /Scene .*Look how far you've come/ })
      .click()
    await expect
      .poll(async () => (await readAudio()).scoreOffsets.at(-1))
      .toBeGreaterThan(10)
    await page.getByRole("button", { name: "Pause story autoplay", exact: true }).click()
    await expect(page.getByRole("button", { name: "Play story", exact: true })).toBeVisible()
    await page.setViewportSize({ width: 320, height: 780 })
    await page.getByRole("button", { name: "Audio settings" }).click()
    await page.getByRole("button", { name: "Music", exact: true }).click()
    await expect(
      page.getByRole("button", { name: "Music", exact: true })
    ).toHaveAttribute("aria-pressed", "false")
    const volume = page.getByRole("slider", { name: "Volume" })
    await volume.focus()
    await page.keyboard.press("ArrowLeft")
    await expect(volume).toHaveValue("60")
    await expect(
      page.getByRole("heading", { name: "Look how far you've come" })
    ).toBeVisible()

    const startsBeforeResume = (await readAudio()).scoreOffsets.length
    await page.getByRole("button", { name: "Play story", exact: true }).click()
    await expect
      .poll(async () => (await readAudio()).scoreOffsets.length)
      .toBeGreaterThan(startsBeforeResume)
    const stopsBeforeMute = (await readAudio()).stops
    await sound.click()
    await expect(sound).toHaveAttribute("aria-pressed", "false")
    await expect
      .poll(async () => (await readAudio()).stops)
      .toBeGreaterThan(stopsBeforeMute)
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(violations).toEqual([])
  })

  test("redirects to the canonical story URL and handles lookup errors", async ({
    page,
  }) => {
    test.setTimeout(100_000)
    await page.goto("/github/Octocat/2025")
    await expect(page).toHaveURL(/\/github\/octocat\/2025$/)
    await expect(
      page.getByRole("heading", { level: 1, name: "2025 on GitHub" })
    ).toBeVisible({ timeout: 60_000 })
    await expect(
      page.getByRole("button", { name: "Pause story autoplay", exact: true })
    ).toBeVisible()
    await expect(page.getByRole("button", { name: "Play story", exact: true })).toHaveCount(0)

    await page.goto("/github/octocat/1999")
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Year Outside Supported Range/i,
      })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: /Try Another Profile/i })
    ).toBeVisible()

    await page.goto("/github/yearbits-missing-user-9999999/2025")
    await expect(
      page.getByRole("heading", { level: 1, name: /Profile Not Found/i })
    ).toBeVisible()
  })

  test("keeps the world across keyboard navigation, previews the sky, and passes responsive axe checks", async ({
    page,
  }, testInfo) => {
    test.setTimeout(130_000)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/github/torvalds/2025")
    await expect(
      page.getByRole("heading", { level: 1, name: "2025 on GitHub" })
    ).toBeVisible({ timeout: 60_000 })
    const world = page.locator("[data-story-sky]")

    const scan = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze()
      expect(violations).toEqual([])
    }
    await scan()

    const overlayCards = page.locator("[data-story-overlay]")
    await expect(overlayCards).toHaveCount(2)
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 780 })
      expect(await overlayCards.evaluateAll((cards) => cards.every((card) => {
        const text = card.firstElementChild
        if (!text) return false
        const original = text.textContent
        text.textContent = "very-long-github-owner/".repeat(6)
        const bounds = card.getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(text)
        const lines = [...range.getClientRects()]
        const wrapsInside = lines.length > 1 && lines.every((line) =>
          line.left >= bounds.left && line.right <= bounds.right &&
          line.top >= bounds.top && line.bottom <= bounds.bottom)
        text.textContent = original
        return wrapsInside
      }))).toBe(true)
    }

    await page.getByRole("button", { name: "Start Story" }).click()
    await expect(page.getByRole("status").filter({ hasText: "It all started with a bit" })).toContainText(
      "It all started with a bit"
    )
    await expect(
      page.getByRole("button", { name: "Play story autoplay" })
    ).toBeVisible()
    await page.keyboard.press("ArrowRight")
    await expect(world).toHaveAttribute("data-story-structures", /flowers/)
    await page.keyboard.press("ArrowRight")
    await expect(world).toHaveAttribute(
      "data-story-structures",
      /flowers stones/
    )

    await page
      .getByRole("button", { name: /Scene .*A garden of four seasons/ })
      .click()
    await expect(world).toHaveAttribute("data-story-structures", /calendar/)
    await page
      .getByRole("button", { name: "View contribution calendar" })
      .click()
    await expect(page.getByRole("grid")).toBeVisible()
    await page
      .getByLabel("Annual contribution calendar scrollable grid")
      .focus()
    await page.keyboard.press("ArrowRight")
    await expect(
      page.getByRole("heading", { name: "A garden of four seasons" })
    ).toBeVisible()
    await page
      .getByRole("button", { name: "Hide contribution calendar" })
      .click()

    await page
      .getByRole("button", { name: /Scene .*When the world sleeps/ })
      .click()
    await page.getByRole("button", { name: "Night", exact: true }).click()
    await expect(world).toHaveAttribute("data-story-sky", "night")
    await page.getByRole("button", { name: "Morning", exact: true }).click()
    await expect(world).toHaveAttribute("data-story-sky", "morning")

    await page
      .getByRole("button", { name: /Scene .*Look how far you've come/ })
      .click()
    await expect(world).toHaveAttribute(
      "data-story-structures",
      /flowers stones .*calendar/
    )
    await expect(
      page.getByRole("link", { name: "Full Summary" })
    ).toHaveAttribute("href", "/github/torvalds/2025/summary")

    for (const [width, height] of [
      [320, 568],
      [360, 780],
      [768, 1024],
      [1440, 900],
      [740, 320],
    ]) {
      await page.setViewportSize({ width, height })
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      ).toBe(true)
    }
    await page.setViewportSize({ width: 320, height: 780 })
    await scan()
    await testInfo.attach("cinematic-finale-mobile", {
      body: await world.screenshot(),
      contentType: "image/png",
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await testInfo.attach("cinematic-finale-desktop", {
      body: await world.screenshot(),
      contentType: "image/png",
    })

    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(
      page.getByRole("heading", { name: "Until next year" })
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Download Your Yearbits" })
    ).toBeVisible()
    await page
      .getByRole("button", { name: "Replay story from beginning" })
      .click()
    await expect(page.getByRole("status")).toContainText(
      "It all started with a bit"
    )
    await expect(world).not.toHaveAttribute("data-story-structures", /flowers/)
  })
})
