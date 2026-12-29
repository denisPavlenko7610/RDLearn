import { expect, test } from "@playwright/test";

test("an algorithm plays step by step and accepts the learner's own numbers", async ({ page }) => {
  await page.goto("/learn/algorithms/logarithms");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const player = page.getByRole("region", { name: /^Посмотри по шагам/ }).first();
  const position = player.getByRole("slider", { name: "Номер шага" });
  const note = player.locator(".visual-note");

  const start = await note.innerText();
  await player.getByRole("button", { name: "Шаг вперёд" }).press("Enter");
  await expect(position).toHaveAttribute("aria-valuetext", /^Шаг 2 из/);
  await expect(note).not.toHaveText(start);
  await player.getByRole("button", { name: "Шаг назад" }).press("Enter");
  await expect(note).toHaveText(start);

  await player.getByRole("button", { name: "Свои данные" }).click();
  await player.getByRole("textbox").first().fill("4, x");
  await player.getByRole("button", { name: "Показать", exact: true }).click();
  await expect(player.getByRole("alert")).toContainText("целые числа");
  await player.getByRole("textbox").first().fill("4 8 9");
  await player.getByRole("button", { name: "Показать", exact: true }).click();
  await expect(player.getByRole("alert")).toBeEmpty();
  await expect(player.locator(".visual-scene")).toContainText("9");
  await expect(player.locator(".visual-scene")).not.toContainText("120");
});

test("a class diagram shows the calls and fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/csharp-patterns/decorator");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const diagram = page.getByRole("figure").filter({ hasText: "Схема" }).first();
  await diagram.getByRole("button", { name: "Шаг вперёд" }).click();
  await expect(diagram.locator('.diagram-box[data-state="active"]')).not.toHaveCount(0);
  await expect(diagram.locator(".visual-note")).not.toBeEmpty();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
