import { expect, test } from "@playwright/test";

// Avoid recording the animated editor on every action in WebKit.
test.use({ reducedMotion: "reduce", trace: { mode: "retain-on-failure", screenshots: false, snapshots: false } });

test("the common navigation reaches search and progress from the playground", async ({
  page,
}) => {
  await page.goto("/playground");
  await expect(page.locator(".cm-content")).toBeVisible();
  const navigation = page.locator(".shell-nav");
  const search = navigation.locator('a[href="/search"]');
  const progress = navigation.locator('a[href="/progress"]');

  await expect(search).toBeVisible();
  await expect(progress).toBeVisible();
  await search.click();
  await expect(page).toHaveURL(/\/search$/);
  await expect(navigation.locator('a[href="/search"]')).toHaveAttribute(
    "aria-current",
    "page",
  );

  await progress.click();
  await expect(page).toHaveURL(/\/progress$/);
  await expect(navigation.locator('a[href="/progress"]')).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("mobile navigation reaches progress with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/playground");
  const navigation = page.locator(".shell-nav");
  const progress = navigation.locator('a[href="/progress"]');

  await expect(page.locator(".cm-content")).toBeVisible();
  await expect(navigation).toBeVisible();
  await expect(progress).toBeVisible();
  for (let index = 0; index < 10; index += 1) {
    if (await progress.evaluate((link) => link === document.activeElement))
      break;
    await page.keyboard.press("Tab");
  }
  await expect(progress).toBeFocused({ timeout: 5000 });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/progress$/);
  await expect(navigation.locator('a[href="/progress"]')).toHaveAttribute(
    "aria-current",
    "page",
  );
});
