import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

test("a topic opens by direct link, without finishing other courses or topics", async ({
  page,
}) => {
  await page.goto("/learn/computer-science-basic/hash-tables");
  await expect(
    page.getByRole("heading", { name: "Хеш-таблицы" }).first(),
  ).toBeVisible();

  await page.goto("/learn/computer-science-basic");
  // Both topics are links at once; a finished first one is not required for the second.
  for (const slug of ["integers-in-memory", "hash-tables"]) {
    await expect(
      page.locator(`.district a[href="/learn/computer-science-basic/${slug}"]`),
    ).toHaveCount(1);
  }

  await page.goto("/learn");
  await page.getByText("Отдельные курсы", { exact: true }).click();
  await page
    .getByRole("searchbox", { name: "Поиск по курсам" })
    .fill("Computer Science");
  await expect(
    page.locator('.practice-tasks a[href="/learn/computer-science-basic"]'),
  ).toBeVisible();
});

test("the exercises of both topics accept their solutions", async ({
  page,
}) => {
  for (const id of ["csc-ex-001", "csc-ex-002", "csc-ex-003", "csc-ex-004"]) {
    await page.goto("/practice/" + id);
    const check = page.getByRole("button", { name: /Проверить/ });
    await expect(check).toBeEnabled({ timeout: 180_000 });
    await replaceSource(page, readSolution(id));
    await check.click();
    await expect(page.locator("#practice-output .result-state")).toHaveText(
      "ПРОВЕРКА ПРОЙДЕНА",
    );
  }
});

test("a lesson offers the topic and the topic leads back", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/learn/csharp-basic/cs-lesson-013");
  const whole = page.getByRole("button", { name: "Показать урок целиком" });
  await expect(page.locator(".lesson-article h1")).toBeAttached();
  if (await whole.isVisible()) await whole.click();
  await page
    .getByRole("region", { name: "Если интересно, почему так" })
    .getByRole("link", { name: /Хеш-таблицы/ })
    .click();
  await expect(page).toHaveURL(/hash-tables\?from=cs-lesson-013$/);

  const back = page.getByRole("link", { name: /Вернуться к уроку/ }).first();
  await expect(back).toBeVisible();
  // The way back stays after the address has lost the query, for example after an exercise.
  await page.goto("/learn/computer-science-basic/hash-tables");
  await back.click();
  await expect(page).toHaveURL(/\/learn\/csharp-basic\//);
  // Compare the scrollable area with the layout viewport, which excludes scrollbars.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
});
