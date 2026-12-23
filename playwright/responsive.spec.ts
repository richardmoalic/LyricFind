/**
 * ==========================================================
 * NAME: responsive.spec.ts
 * TYPE: Playwright responsive test suite
 * PURPOSE: Verifies 320px layouts avoid horizontal overflow and primary controls meet 44px touch targets across key states.
 * DEPENDENCIES: @playwright/test
 * USE CASES: Mobile and desktop responsive regression coverage.
 * ==========================================================
 */
import {
  expect,
  test,
  type Locator,
  type Page,
} from "@playwright/test";

const lyrics = "It's close to midnight\nSomething evil's lurking in the dark";
const cover = "https://example.com/thriller.jpg";
const artistImage = "https://example.com/michael-jackson.jpg";
const imageSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"></svg>';

const suggestion = {
  title: "Thriller",
  artist: { name: "Michael Jackson", picture_medium: artistImage },
  album: { cover_big: cover },
  duration: 358,
  preview: "https://example.com/preview.mp3",
};

async function mockSuccessfulRoutes(page: Page): Promise<void> {
  await page.route("https://example.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: imageSvg,
    });
  });
  await page.route("**/suggest/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [suggestion] }),
    });
  });
  await page.route("**/v1/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ lyrics }),
    });
  });
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
}

async function expectMinTouchTarget(locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

test.describe("responsive UI and UX", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
  });

  test("has no horizontal overflow at 320px across UI states", async ({
    page,
  }) => {
    await mockSuccessfulRoutes(page);
    await page.goto("/");
    await expectNoHorizontalOverflow(page);

    await page.getByLabel("Song name").fill("thril");
    await expect(page.getByRole("listbox")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole("option", { name: /Thriller/ }).click();

    let releaseRequest: (() => void) | undefined;
    const pendingRequest = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    await page.unroute("**/v1/**");
    await page.route("**/v1/**", async (route) => {
      await pendingRequest;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ lyrics }),
      });
    });

    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("status")).toContainText("Loading...");
    await expectNoHorizontalOverflow(page);

    try {
      releaseRequest?.();
      await expect(page.getByText(/It's close to midnight/)).toBeVisible();
      await expect(
        page.getByRole("img", { name: "Artist photo of Michael Jackson" }),
      ).toBeVisible();
    } finally {
      releaseRequest?.();
    }
    await expectNoHorizontalOverflow(page);

    await page.unroute("**/suggest/**");
    await page.route("**/suggest/**", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Service unavailable" }),
      });
    });
    await page.getByLabel("Artist name").fill("Michael");
    await expect(page.getByRole("alert")).toContainText(
      "Failed to fetch suggestions",
    );
    await expectNoHorizontalOverflow(page);

    await page.unroute("**/v1/**");
    await page.route("**/v1/**", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Internal Server Error" }),
      });
    });
    await page.getByLabel("Artist name").fill("Error Artist");
    await page.getByLabel("Song name").fill("Broken Song");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "Internal Server Error",
    );
    await expectNoHorizontalOverflow(page);
  });

  test("keeps primary controls at least 44px touch targets", async ({
    page,
  }) => {
    await mockSuccessfulRoutes(page);
    await page.unroute("**/v1/**");
    await page.route("**/v1/**", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Internal Server Error" }),
      });
    });
    await page.goto("/");

    await expectMinTouchTarget(page.getByLabel("Artist name"));
    await expectMinTouchTarget(page.getByLabel("Song name"));
    await expectMinTouchTarget(
      page.getByRole("button", { name: "Search" }),
    );

    await page.getByLabel("Song name").fill("thril");
    const option = page.getByRole("option", { name: /Thriller/ });
    await expect(option).toBeVisible();
    await expectMinTouchTarget(option);
    await option.click();

    await page.getByRole("button", { name: "Search" }).click();
    const retry = page.getByRole("button", { name: "Try again" });
    await expect(retry).toBeVisible();
    await expectMinTouchTarget(retry);
  });

  test("has no horizontal overflow below 320px on idle", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 300, height: 640 });
    await mockSuccessfulRoutes(page);
    await page.goto("/");
    await expectNoHorizontalOverflow(page);
  });
});
