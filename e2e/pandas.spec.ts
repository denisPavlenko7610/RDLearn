import { expect, test } from "@playwright/test";
import { replaceSource } from "./editor-helper";
import { readSolution } from "./solutions";

const slow = { timeout: 240_000 };

test("a lesson reads a table and draws a chart under the example", async ({ page }) => {
  await page.goto("/learn/data-analysis/matplotlib-first-chart");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const example = page.locator(".lesson-example").nth(1);
  await example.getByRole("button", { name: /Запустить/ }).click(slow);
  const chart = example.getByRole("img", { name: "График: Пассажиры трамвая по дням" });
  await expect(chart).toBeVisible(slow);
  expect(await chart.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(600);
});

test("an exercise about a chart is checked in the browser", async ({ page }) => {
  await page.goto("/practice/da-ex-037");
  const check = page.getByRole("button", { name: /Проверить/ });
  await expect(check).toBeEnabled(slow);
  await check.click();
  const state = page.locator("#practice-output .result-state");
  await expect(state).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ", slow);
  await replaceSource(page, readSolution("da-ex-037"));
  await check.click();
  await expect(state).toHaveText("ПРОВЕРКА ПРОЙДЕНА", slow);
  await expect(page.getByRole("img", { name: "График: Гости оранжереи" })).toBeVisible();
});
