import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

const slow = { timeout: 240_000 };

test("a lesson runs a FastAPI server and shows every answer", async ({ page }) => {
  await page.goto("/learn/python-web/fastapi-first-server");
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  const example = page.locator(".lesson-example").first();
  await expect(example.getByText("GET /tea")).toBeVisible();
  await example.getByRole("button", { name: /Запустить/ }).click(slow);
  await expect(example.getByText(/404 Not Found/)).toBeVisible(slow);
});

// The first one has a database, the second one runs tests of the learner with pytest.
for (const id of ["pw-ex-026", "pw-ex-043"]) {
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
