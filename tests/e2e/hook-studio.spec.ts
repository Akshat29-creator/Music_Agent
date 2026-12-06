import { expect, test } from "@playwright/test";

test("Fix this hook opens Hook Studio, filters lanes, compares A/B, and saves manual hook", async ({
  page,
}) => {
  await page.goto("/play?demo=1");

  await expect(page.getByTestId("fix-hook-btn")).toBeVisible();
  await page.getByTestId("fix-hook-btn").click();
  await expect(page).toHaveURL(/\/studio\?trackId=track-high-rated-gabru/, {
    timeout: 10000,
  });
  await expect(
    page.getByRole("heading", { name: "Hook Studio" })
  ).toBeVisible();

  await expect(page.getByTestId("studio-track-list")).toContainText(
    "High Rated Gabru"
  );
  await expect(page.getByTestId("studio-track-list")).toContainText(
    "Chaiyya Chaiyya"
  );

  // Filter by Diwali lane
  await page.getByRole("button", { name: "Diwali" }).click();
  await expect(page.getByTestId("studio-track-list")).toContainText("Ghoomar");

  // Edit IN / OUT seconds and toggle A/B
  await page.getByTestId("input-hook-start").fill("52");
  await page.getByTestId("input-hook-end").fill("94");
  await page.getByTestId("ab-old-btn").click();
  await page.getByTestId("ab-new-btn").click();

  // Save manual hook and verify priority winner becomes manual + verified
  await page.getByTestId("save-hook-btn").click();
  await expect(page.getByTestId("studio-hook-status")).toContainText(
    /verified · manual \(100%\)/i
  );
  await expect(page.getByTestId("hook-history-list")).toContainText(
    /manual · 52s–94s/i
  );
});
