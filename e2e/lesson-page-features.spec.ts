import { expect, test } from "@playwright/test";

test("lesson page shows exercise progress and opens a runnable example in the playground", async ({ page }) => {
  const browserName = page.context().browser()?.browserType().name();
  if (browserName === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  }
  await page.goto("/learn/csharp-basic/cs-lesson-001");
  await expect(page.locator(".lesson-article h1")).toHaveText("Вывод в консоль: Console.WriteLine");
  await expect(page.getByRole("navigation", { name: "Темы курса" })).toBeVisible();

  const showWholeLesson = page.getByRole("button", { name: "Показать урок целиком" });
  if (await showWholeLesson.isVisible()) await showWholeLesson.click();
  await expect(page.getByRole("navigation", { name: "Соседние уроки" })).toBeVisible();

  const exerciseStatus = page.locator(".lesson-exercises .lesson-exercise-status").first();
  await expect(exerciseStatus).toHaveAttribute("data-state", "ahead");
  await expect(exerciseStatus).toHaveText("Не начато");

  const example = page.locator(".lesson-example").first();
  const openInPlayground = example.getByRole("button", { name: "Открыть в песочнице" });
  await expect(example).toBeVisible();
  await example.getByRole("button", { name: "Копировать" }).click();
  await expect(example.getByRole("status")).toHaveText("Скопировано");
  if (browserName === "chromium") {
    const copiedCode = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedCode).toContain("Console.WriteLine");
  }

  await openInPlayground.click();
  await expect(page).toHaveURL(/\/playground\?lessonExample=/);
  await expect(page.locator(".cm-content")).toContainText("Console.WriteLine");
});