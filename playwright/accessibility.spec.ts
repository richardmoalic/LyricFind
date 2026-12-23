/**
 * ==========================================================
 * NAME: accessibility.spec.ts
 * TYPE: Playwright accessibility test suite
 * PURPOSE: Runs axe WCAG 2.1 AA scans across idle, suggestion, error, loading, success, and retryable error states.
 * DEPENDENCIES: @axe-core/playwright, @playwright/test
 * USE CASES: Cross-browser accessibility regression checks.
 * ==========================================================
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function mockDefaultRoutes(page: Page): Promise<void> {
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

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  const violations = results.violations.map((violation) => {
    const targets = violation.nodes
      .map((node) => node.target.join(" "))
      .join(", ");
    return `${violation.id}: ${violation.help} (${targets})`;
  });

  expect(results.passes.length).toBeGreaterThan(0);
  expect(results.violations, violations.join("\n")).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await mockDefaultRoutes(page);
  await page.goto("/");
});

test("has no WCAG 2.1 AA violations in the idle state", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "LyricFind" })).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

test("has no WCAG 2.1 AA violations with suggestions open", async ({ page }) => {
  await page.getByLabel("Song name").fill("thril");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.getByRole("option", { name: /Thriller/ })).toBeVisible();

  await expectNoAccessibilityViolations(page);
});

test("has no WCAG 2.1 AA violations when suggestions fail", async ({
  page,
}) => {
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

  await expectNoAccessibilityViolations(page);
});

test("has no WCAG 2.1 AA violations while loading lyrics", async ({ page }) => {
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

  await page.getByLabel("Artist name").fill("Michael Jackson");
  await page.getByLabel("Song name").fill("Thriller");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("status")).toContainText("Loading...");

  try {
    await expectNoAccessibilityViolations(page);
  } finally {
    releaseRequest?.();
  }
});

test("has no WCAG 2.1 AA violations with lyrics and metadata", async ({
  page,
}) => {
  await page.getByLabel("Song name").fill("thril");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("option", { name: /Thriller/ }).click();
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByRole("region", { name: "Lyrics result" })).toBeVisible();
  await expect(page.getByText("Artist: Michael Jackson")).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

test("has no WCAG 2.1 AA violations with a retryable API error", async ({
  page,
}) => {
  await page.unroute("**/v1/**");
  await page.route("**/v1/**", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ error: "Internal Server Error" }),
    });
  });

  await page.getByLabel("Artist name").fill("Michael Jackson");
  await page.getByLabel("Song name").fill("Thriller");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByRole("alert")).toContainText(
    "Internal Server Error",
  );
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expectNoAccessibilityViolations(page);
});
