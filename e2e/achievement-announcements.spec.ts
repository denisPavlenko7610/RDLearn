import { expect, test } from "@playwright/test";

test("announces the first visit once without blocking the page", async ({ page }) => {
  await page.goto("/");

  const announcement = page.locator(".achievement-announcement");
  await expect(announcement).toBeVisible({ timeout: 15_000 });
  await expect(announcement).toContainText("Первый шаг");
  await expect(announcement).toHaveAttribute("role", "status");
  await expect(announcement).toHaveAttribute("aria-live", "polite");
  await expect(announcement).toHaveCSS("pointer-events", "none");

  await page.reload();
  await expect(announcement).toHaveCount(0);
});