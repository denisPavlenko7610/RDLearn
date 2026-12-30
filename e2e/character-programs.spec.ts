import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

test("a character asks for a program and answers when it works", async ({
  page,
}) => {
  await page.goto("/practice/cs-ex-047");
  const task = page.locator(".exercise-card");
  await expect(task.locator(".story-after")).toContainText("Рен");
  await expect(task.locator(".story-after")).toContainText("обогреватель");

  const output = page.locator("#practice-output");
  await expect(output.locator(".story-after")).toHaveCount(0);
  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 360_000 });
  await replaceSource(page, readSolution("cs-ex-047"));
  await checkButton.click();
  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(output.locator(".story-after")).toContainText("Соседка");

  await checkButton.click();
  await expect(output.locator(".story-after")).toContainText("под стеклом");
});

test("the program is offered after the lesson and does not hold it back", async ({
  page,
}) => {
  await page.goto("/practice/cs-ex-007");
  const output = page.locator("#practice-output");
  const offer = output.locator(".request-offer a");
  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 360_000 });
  await replaceSource(page, readSolution("cs-ex-007"));
  await checkButton.click();
  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(offer).toHaveCount(0);

  await page.goto("/practice/cs-ex-008");
  await expect(checkButton).toBeEnabled({ timeout: 360_000 });
  await replaceSource(page, readSolution("cs-ex-008"));
  await checkButton.click();
  await expect(output.locator(".story-after")).toBeVisible();
  await expect(offer).toHaveText("Рен просит помочь: «Смета для Рена»");
  await expect(offer).toHaveAttribute("href", "/practice/cs-ex-047");
});
