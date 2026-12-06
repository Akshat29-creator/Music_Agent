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
  await expect(page.getByTestId("ambient-mood-backdrop")).toHaveAttribute(
    "data-visual-variant",
    "mehendi-henna"
  );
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
  await expect(page.getByTestId("console-mood-stage")).toHaveAttribute(
    "data-visual-variant",
    "mehendi-henna"
  );
  await expect(page.getByTestId("hero-mood-ornament")).toContainText(
    /Henna Mandala Lounge/i
  );

  expect(consoleErrors).toEqual([]);
});

test("Direct /play navigation hydrates cleanly with zero SSR mismatch", async ({
  page,
}) => {
  const hydrationErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && /hydration|mismatch/i.test(msg.text())) {
      hydrationErrors.push(msg.text());
    }
  });

  await page.goto(
    "/play?vibe=2am%20after-party&lane=english:edm&mood=after-party"
  );
  await expect(page.getByTestId("live-queue-list")).toBeVisible();
  await expect(page.getByTestId("console-mood-stage")).toHaveAttribute(
    "data-visual-variant",
    "afterparty-lasers"
  );
  await expect(page.getByTestId("open-crowd-link")).toHaveAttribute(
    "href",
    /^\/crowd\/[a-z0-9-]+$/
  );

  expect(hydrationErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
