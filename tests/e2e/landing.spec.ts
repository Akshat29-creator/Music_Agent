import { expect, test } from "@playwright/test";

test("Creative 3-step DJ Wizard (Occasion -> Languages -> Crowd & Mix) launches custom set on /play", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /WHICH FUNCTION\?/i })
  ).toBeVisible();

  // Step 1: Select MEHENDI
  await page.getByTestId("mood-card-mehendi").click();
  await expect(
    page.getByRole("heading", { name: /WHAT ARE WE PLAYING\?/i })
  ).toBeVisible();

  // Step 2: Multi-select MARATHI and advance to Step 3
  await page.getByTestId("lang-card-marathi").click();
  await page.getByTestId("wizard-next-btn").click();

  await expect(
    page.getByRole("heading", { name: /DIAL IN THE DJ BOOTH\./i })
  ).toBeVisible();

  // Step 3: Pick Era + Trajectory and launch set
  await page.getByTestId("era-card-retro").click();
  await page.getByTestId("trajectory-card-bangers").click();
  await page.getByTestId("wizard-launch-btn").click();

  await expect(page).toHaveURL(/\/play\?.*mood=mehendi.*era=retro/);
  await expect(page.getByTestId("live-queue-list")).toBeVisible();

  expect(consoleErrors).toEqual([]);
});
