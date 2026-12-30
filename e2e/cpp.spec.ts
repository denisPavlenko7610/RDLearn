import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

const slow = { timeout: 240_000 };

test("threads take turns in a lesson, and a data race stops the program", async ({ page }) => {
  await page.goto("/learn/cpp-advanced/cpp-threads-jthread");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const examples = page.locator(".lesson-example");
  const turns = examples.filter({ hasText: "std::thread left" });
  await turns.getByRole("button", { name: /Запустить/ }).click(slow);
  await expect(turns.getByText("правый 2")).toBeVisible(slow);
  const race = examples.filter({ hasText: "std::jthread left" });
  await race.getByRole("button", { name: /Запустить/ }).click(slow);
  await expect(race.getByText(/Гонка данных: поток 1 и поток 2/)).toBeVisible(slow);
});

// The second one has a pool of threads, a queue and a condition variable.
for (const id of ["ca-ex-022", "ca-ex-913"]) {
  test(`${id} is checked in the browser`, async ({ page }) => {
    await page.goto(`/practice/${id}`);
    const check = page.getByRole("button", { name: /Проверить/ });
    await expect(check).toBeEnabled(slow);
    await check.click();
    const state = page.locator("#practice-output .result-state");
    await expect(state).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ", slow);
    await replaceSource(page, readSolution(id));
    await check.click();
    await expect(state).toHaveText("ПРОВЕРКА ПРОЙДЕНА", slow);
  });
}
