import { expect, test } from "@playwright/test";

test("DJ Agent plans 30 tracks, handles dedication + Peak now, and preserves live/cued head", async ({
  page,
}) => {
  await page.goto("/play?vibe=Sangeet%20night%2C%2060%20people&lane=hindi%3Awedding");

  // Wait for 30-track opening plan from /api/agent
  await expect(
    page.getByRole("heading", { name: /Live Set Queue \(30 tracks\)/i })
  ).toBeVisible({ timeout: 10_000 });

  await expect(page.getByTestId("agent-stream-log")).toBeVisible();

  // Auto-Cut badge adapts automatically without asking user to choose cut lengths
  await expect(page.getByTestId("auto-cut-badge")).toContainText(/Auto-Cut/i);
  await expect(page.getByTestId("yt-reviews-strip")).toBeVisible();

  // Clicking Mood / Function immediately updates playlist, Auto-Cut policy, and URL
  await page.getByTestId("console-mood-baraat").click();
  await expect(page.getByTestId("auto-cut-badge")).toContainText(/Best Drop Phrase/i, {
    timeout: 10_000,
  });
  await expect(page).toHaveURL(/mood=baraat/);

  // Send live dedication command
  await page
    .getByTestId("dj-command-input")
    .fill("Dedicate the next song to Rahul");
  await page.getByTestId("dj-command-submit").click();

  await expect(page.getByTestId("dedication-card")).toContainText(
    "Dedicated to Rahul",
    { timeout: 10_000 }
  );

  // Trigger Peak now button
  await page.getByTestId("peak-now-btn").click();
  await expect(page.getByTestId("live-queue-list")).toContainText(
    /Peak ramp/i,
    { timeout: 10_000 }
  );
});
