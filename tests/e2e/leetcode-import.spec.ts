import { expect, test } from "@playwright/test";

test.describe("LeetCode Local Import", () => {
  test("loads sample LeetCode recap into StoryPlayer without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/leetcode");

    await expect(
      page.getByRole("heading", { name: /Import your LeetCode JSON archive/i }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: /Load Sample LeetCode Recap/i })
      .click();

    await expect(
      page.getByRole("button", { name: /Import Another File/i }),
    ).toBeVisible();

    await expect(page.getByText(/algo_explorer/i).first()).toBeVisible();

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});

