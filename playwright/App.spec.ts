/**
 * ==========================================================
 * NAME: App.spec.ts
 * TYPE: Playwright end-to-end test suite
 * PURPOSE: Verifies the home page, valid/invalid searches, suggestion prefill, error recovery, manual retry, and unsafe image blocking with mocked routes.
 * DEPENDENCIES: @playwright/test
 * USE CASES: Cross-browser regression coverage for core user flows.
 * ==========================================================
 */
import { expect, test } from "@playwright/test";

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

test.beforeEach(async ({ page }) => {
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
  await page.goto("/");
});

test("renders the idle form", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "LyricFind" })).toBeVisible();
  await expect(page.getByLabel("Artist name")).toHaveValue("");
  await expect(page.getByLabel("Song name")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Search" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Lyrics result" })).toHaveCount(0);
});

test("searches for lyrics and clears the inputs", async ({ page }) => {
  await page.getByLabel("Artist name").fill("Michael Jackson");
  await page.getByLabel("Song name").fill("Thriller");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Artist: Michael Jackson")).toBeVisible();
  await expect(page.getByText("Track: Thriller")).toBeVisible();
  await expect(page.getByText(/It's close to midnight/)).toBeVisible();
  await expect(page.getByLabel("Artist name")).toHaveValue("");
  await expect(page.getByLabel("Song name")).toHaveValue("");
});

test("ignores a submit with a missing field", async ({ page }) => {
  await page.getByLabel("Artist name").fill("Michael Jackson");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Artist: Michael Jackson")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Lyrics result" })).toHaveCount(0);
});

test("prefills from the suggestion dropdown", async ({ page }) => {
  await page.getByLabel("Song name").fill("thril");
  await expect(page.getByRole("listbox")).toBeVisible();

  await page.getByRole("option", { name: /Thriller/ }).click();
  await expect(page.getByLabel("Artist name")).toHaveValue("Michael Jackson");
  await expect(page.getByLabel("Song name")).toHaveValue("Thriller");

  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Artist: Michael Jackson")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Cover art for Thriller by Michael Jackson" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Artist photo of Michael Jackson" }),
  ).toBeVisible();
  await expect(page.getByText("5:58")).toBeVisible();
});

test("shows No lyrics found for an unknown track", async ({ page }) => {
  await page.unroute("**/v1/**");
  await page.route("**/v1/**", async (route) => {
    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: "No lyrics found" }),
    });
  });

  await page.getByLabel("Artist name").fill("Nonexistent Artist");
  await page.getByLabel("Song name").fill("Nonexistent Song");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Oops something went wrong!")).toBeVisible();
  await expect(page.getByText("No lyrics found")).toBeVisible();
});

test("recovers after an error with a valid search", async ({ page }) => {
  let attempt = 0;
  await page.unroute("**/v1/**");
  await page.route("**/v1/**", async (route) => {
    attempt += 1;
    if (attempt === 1) {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ error: "No lyrics found" }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ lyrics }),
    });
  });

  await page.getByLabel("Artist name").fill("Unknown");
  await page.getByLabel("Song name").fill("Unknown");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("No lyrics found")).toBeVisible();

  await page.getByLabel("Artist name").fill("Michael Jackson");
  await page.getByLabel("Song name").fill("Thriller");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText(/It's close to midnight/)).toBeVisible();
  await expect(page.getByText("No lyrics found")).toHaveCount(0);
});

test("retries a failed lyrics request with Try again", async ({ page }) => {
  let attempt = 0;
  await page.unroute("**/v1/**");
  await page.route("**/v1/**", async (route) => {
    attempt += 1;
    if (attempt === 1) {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Internal Server Error" }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ lyrics }),
    });
  });

  await page.getByLabel("Artist name").fill("Michael Jackson");
  await page.getByLabel("Song name").fill("Thriller");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Internal Server Error")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();

  await expect(page.getByText(/It's close to midnight/)).toBeVisible();
  await expect(page.getByText("Internal Server Error")).toHaveCount(0);
});

test("shows a suggestion error alert without blocking direct search", async ({ page }) => {
  await page.unroute("**/suggest/**");
  await page.route("**/suggest/**", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Service unavailable" }),
    });
  });

  await page.getByLabel("Artist name").fill("Michael Jackson");
  await expect(page.getByRole("alert")).toContainText(
    "Failed to fetch suggestions",
  );
  await expect(page.getByRole("listbox")).toHaveCount(0);

  await page.getByLabel("Song name").fill("Thriller");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText(/It's close to midnight/)).toBeVisible();
});

test("does not render unsafe suggestion image URLs", async ({ page }) => {
  await page.unroute("**/suggest/**");
  await page.route("**/suggest/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            ...suggestion,
            artist: {
              name: "Michael Jackson",
              picture_medium: "javascript:alert(1)",
            },
            album: {
              cover_big:
                "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E",
            },
          },
        ],
      }),
    });
  });

  await page.getByLabel("Song name").fill("thril");
  const option = page.getByRole("option", { name: /Thriller/ });
  await expect(option).toBeVisible();
  await expect(option.locator("img")).toHaveCount(0);

  await option.click();
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Artist: Michael Jackson")).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Cover art|Artist photo/ }),
  ).toHaveCount(0);
});

test("is usable at 320px without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.reload();
  await page.getByLabel("Song name").fill("thril");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("option", { name: /Thriller/ }).click();
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Artist: Michael Jackson")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Artist photo of Michael Jackson" }),
  ).toBeVisible();
  await expect(page.getByText("5:58")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
