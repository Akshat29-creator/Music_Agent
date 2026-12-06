import { expect, test } from "@playwright/test";

test("Crowd Mode guest request -> host approve -> Party Screen TV mode -> Recap & Export", async ({
  page,
}) => {
  const savePromise = page.waitForResponse(
    (res) => res.url().includes("/api/sets") && res.request().method() === "POST" && res.status() === 200
  );
  await page.goto("/play?demo=1");
  await savePromise;

  const crowdHref = await page
    .getByTestId("open-crowd-link")
    .getAttribute("href");
  expect(crowdHref).toMatch(/^\/crowd\//);
  const slug = crowdHref!.replace("/crowd/", "");
  await expect(page.getByTestId("crowd-qr-url")).toBeVisible();

  // Guest opens Crowd Mode (no signup)
  await page.goto(crowdHref!);
  await expect(
    page.getByRole("heading", { name: /Request a Song \(No Signup\)/i })
  ).toBeVisible();
  await expect(page.getByTestId("ambient-mood-backdrop")).toBeVisible();

  // Filter strictly to Hindi songs, then return to All Languages and Show All
  await page.getByTestId("crowd-lang-hindi").click();
  await expect(page.getByTestId("crowd-catalog-summary")).toContainText(
    /Showing \d+ of \d+ matching songs/
  );
  const hindiSummary = await page.getByTestId("crowd-catalog-summary").textContent();
  expect(hindiSummary).not.toContain("of 12 matching");

  await page.getByTestId("crowd-lang-all").click();
  await page.getByTestId("crowd-show-all-btn").click();
  await expect(page.getByTestId("crowd-catalog-list").locator("li")).not.toHaveCount(100);

  await page.getByLabel("Your name").fill("Rohan");
  await page.getByLabel("Dedication message").fill("Rahul");
  await page.getByTestId("request-track-track-tunak-tunak-tun").click();

  await expect(page.getByTestId("crowd-request-list")).toContainText(
    "Tunak Tunak Tun"
  );
  await page.getByTestId("crowd-fire-btn").click();
  await expect(page.getByTestId("crowd-fire-btn")).toContainText("Fire (1)");

  // Host views shared set /s/<slug> and approves request
  await page.goto(`/s/${slug}?lane=punjabi:party`);
  await expect(page.getByTestId("host-requests-list")).toContainText(
    "Tunak Tunak Tun",
    { timeout: 6000 }
  );

  const approveBtn = page.locator('[data-testid^="approve-req-"]').first();
  await approveBtn.click();

  await expect(page.getByTestId("live-queue-list")).toContainText(
    "Tunak Tunak Tun"
  );
  await expect(page.getByTestId("dedication-card")).toContainText(
    "Dedicated to Rahul"
  );

  // Recap & YouTube export modal
  await page.getByTestId("open-recap-btn").click();
  await expect(page.getByTestId("recap-summary-text")).toContainText(/songs/i);
  await expect(page.getByTestId("export-youtube-link")).toHaveAttribute(
    "href",
    /watch_videos/
  );

  // Party Screen TV Mode
  await page.goto(`/party/${slug}`);
  await expect(page.getByTestId("party-fire-counter")).toContainText("1");
  await expect(page.getByText(/Now Playing/i)).toBeVisible();
});
