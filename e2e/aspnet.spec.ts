import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

const slow = { timeout: 180_000 };

test("a lesson runs a server and shows every answer", async ({ page }) => {
  await page.goto("/learn/aspnet-core/aspnet-middleware");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const example = page.locator(".lesson-example").first();
  await expect(example.getByText("GET /roof")).toBeVisible();
  await example.getByRole("button", { name: /Запустить/ }).click(slow);
  await expect(example.getByText(/404 Not Found/)).toBeVisible(slow);
});

// The first one needs no database, the second one downloads Entity Framework Core and SQLite.
for (const id of ["asp-ex-001", "asp-ex-929"]) {
  test(`${id} is checked by the answers of the server`, async ({ page }) => {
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
