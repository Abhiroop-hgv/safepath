import { test, expect } from "@playwright/test";

/**
 * E2E tests for the SafePath Emergency Flow.
 * Tests that the UI renders correctly and that the core emergency bridge interaction works.
 */

test.describe("SafePath – Emergency Flow", () => {

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders the SafePath landing page with the panic button", async ({ page }) => {
    await expect(page).toHaveTitle(/SafePath/);
    const panicButton = page.locator("#panic-button");
    await expect(panicButton).toBeVisible();
    await expect(panicButton).toHaveText(/EMERGENCY/i);
  });

  test("renders the manual text input and analyze button", async ({ page }) => {
    const textarea = page.locator("#manual-input");
    await expect(textarea).toBeVisible();
    await expect(textarea).toHaveAttribute("placeholder", /emergency/i);

    const analyzeButton = page.locator("#analyze-button");
    await expect(analyzeButton).toBeVisible();
    // Should be disabled until text is entered
    await expect(analyzeButton).toBeDisabled();
  });

  test("enables the analyze button after typing emergency details", async ({ page }) => {
    const textarea = page.locator("#manual-input");
    await textarea.fill("My friend collapsed and is not breathing!");

    const analyzeButton = page.locator("#analyze-button");
    await expect(analyzeButton).toBeEnabled();
  });

  test("shows analyzing state when emergency is submitted (no API key)", async ({ page }) => {
    // Without a real API key, the API will error — we verify the loading state appears
    const textarea = page.locator("#manual-input");
    await textarea.fill("There is a fire in the kitchen, we need help!");

    const analyzeButton = page.locator("#analyze-button");
    await analyzeButton.click();

    // The "Analyzing Emergency…" spinner should appear briefly
    const analyzingHeading = page.locator("text=Analyzing Emergency");
    await expect(analyzingHeading).toBeVisible({ timeout: 3000 });
  });

  test("panic button has correct ARIA attributes for accessibility", async ({ page }) => {
    const panicButton = page.locator("#panic-button");
    await expect(panicButton).toHaveAttribute("aria-pressed", "false");
    await expect(panicButton).toHaveAttribute("aria-label", /Activate emergency/i);
  });

  test("footer is rendered with expected content", async ({ page }) => {
    const footer = page.locator("footer");
    await expect(footer).toContainText("SafePath");
    await expect(footer).toContainText("Gemini AI");
  });

  test("live announcer ARIA region exists for screen readers", async ({ page }) => {
    const liveRegion = page.locator("#live-announcer");
    await expect(liveRegion).toHaveAttribute("aria-live", "assertive");
  });
});
