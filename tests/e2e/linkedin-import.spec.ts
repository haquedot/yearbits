import { expect, test } from "@playwright/test";

test.describe("LinkedIn Local CSV Import", () => {
  test("loads sample LinkedIn recap into StoryPlayer without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/linkedin");

    await expect(
      page.getByRole("heading", { name: /Import your LinkedIn CSV export/i }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: /Load Sample LinkedIn Recap/i })
      .click();

    await expect(
      page.getByRole("button", { name: /Import Another File/i }),
    ).toBeVisible();

    await expect(page.getByText(/career_builder/i).first()).toBeVisible();

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});

