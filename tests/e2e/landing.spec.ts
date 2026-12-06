import { expect, test } from "@playwright/test";

test("Showstopper Home -> Multi-Page Vibe /plan -> /plan/languages -> /plan/mix launches set on /play", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /YOUR PARTY\./i })
  ).toBeVisible();

  // Interactive lighting preview right on home showcase
  await page.getByTestId("showcase-preview-baraat").click();
  await expect(page.getByTestId("ambient-mood-backdrop")).toHaveAttribute(
    "data-visual-variant",
    "baraat-fireworks"
  );

  // Navigate to Step 1 (/plan)
  await page.getByTestId("start-selection-btn").click();
  await expect(page).toHaveURL(/\/plan/);
  await expect(
    page.getByRole("heading", { name: /WHICH FUNCTION\?/i })
  ).toBeVisible();

  // Step 1 -> Step 2 (/plan/languages) with MEHENDI
  await page.getByTestId("mood-card-mehendi").click();
  await expect(page).toHaveURL(/\/plan\/languages\?mood=mehendi/);
  await expect(page.getByTestId("ambient-mood-backdrop")).toHaveAttribute(
    "data-visual-variant",
    "mehendi-henna"
  );
  await expect(
    page.getByRole("heading", { name: /WHAT ARE WE PLAYING\?/i })
  ).toBeVisible();

  // Step 2 -> Step 3 (/plan/mix)
  await page.getByTestId("lang-card-marathi").click();
  await page.getByTestId("wizard-next-btn").click();
  await expect(page).toHaveURL(/\/plan\/mix\?mood=mehendi/);
  await expect(page.getByTestId("ambient-mood-backdrop")).toHaveAttribute(
    "data-visual-variant",
    "mehendi-henna"
  );
  await expect(
    page.getByRole("heading", { name: /DIAL IN THE DJ BOOTH\./i })
  ).toBeVisible();

  // Step 3: Pick Era + Trajectory and launch set on /play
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
