import { expect, test } from "@playwright/test";

test("the new station crew uses the same portrait layout as existing characters", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const cases = [
    ["/practice/cs-ex-001", "mira"],
    ["/practice/cs-ex-007", "zoya"],
    ["/practice/cs-ex-008", "timur"],
    ["/practice/cs-ex-009", "german"],
  ] as const;
  for (const [route, name] of cases) {
    await page.goto(route);
    const portrait = page.locator(
      `.companion[data-speaker="${name}"] .character-${name}`,
    );
    await expect(portrait).toBeVisible();
    await expect(portrait.locator("..")).toHaveCSS("width", "48px");
    await expect
      .poll(() =>
        portrait.evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await page.goto("/licenses");
  await expect(page.locator(".info-notice")).toContainText("characters/zoya/");
  await expect(page.locator(".info-notice")).toContainText(
    "characters/timur/ and characters/german/",
  );
});
