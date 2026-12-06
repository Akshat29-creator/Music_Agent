import { expect, test } from "@playwright/test";

test("HeroStage BPM pulse, Fire button, queue removal, and DevPanel work", async ({
  page,
}) => {
  await page.goto("/play?demo=1");

  await expect(
    page.getByRole("heading", { name: /Live Set Queue \(5 tracks\)/i })
  ).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--bpm-pulse-ms")
      )
    )
    .toBe("556ms");

  const fireBtn = page.getByTestId("fire-btn");
  await expect(fireBtn).toContainText("Fire (0)");
  await fireBtn.click();
  await expect(fireBtn).toContainText("Fire (1)");

  await page.getByTestId("remove-tail-0").click();
  await expect(
    page.getByRole("heading", { name: /Live Set Queue \(4 tracks\)/i })
  ).toBeVisible();

  await expect(page.getByTestId("play-queue-item-2")).toBeVisible();

  await page.getByTestId("dev-panel-toggle").click();
  await expect(page.getByTestId("dev-panel-body")).toContainText(
    /--bpm-pulse-ms: 556ms/i
  );
});
