import { expect, test } from "@playwright/test";

test("SEO 21 song lists, JSON-LD, PWA manifest, sitemap, Spotify dip mode, and mobile dock work", async ({
  page,
  request,
}) => {
  const manifestRes = await request.get("/manifest.webmanifest");
  expect(manifestRes.status()).toBe(200);
  const manifestJson = (await manifestRes.json()) as { name: string };
  expect(manifestJson.name).toContain("CueClub");

  const sitemapRes = await request.get("/sitemap.xml");
  expect(sitemapRes.status()).toBe(200);
  const sitemapText = await sitemapRes.text();
  expect(sitemapText).toContain("/songs/punjabi-party-songs");

  await page.goto("/songs");
  await expect(
    page.getByRole("heading", { name: /PARTY SONG LISTS/i })
  ).toBeVisible();
  await expect(page.getByTestId("party-song-lists-grid")).toContainText(
    "DIWALI PARTY SONGS"
  );
  await expect(page.getByTestId("party-song-lists-grid")).toContainText(
    "ENGLISH EDM SONGS"
  );

  await page.goto("/songs/punjabi-party-songs");
  await expect(
    page.getByRole("heading", { name: /PUNJABI PARTY SONGS/i })
  ).toBeVisible();
  const ldJson = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  expect(ldJson).toContain('"@type":"ItemList"');

  // Test Spotify dip-only notice & mobile (<700px) dock
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play?demo=1");
  await expect(page.getByTestId("mobile-transport-dock")).toBeVisible();

  await page.getByTestId("spotify-mode-btn").click();
  await expect(page.getByTestId("spotify-dip-notice")).toContainText(
    /single-player only/i
  );
});
