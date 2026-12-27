import { expect, test } from "@playwright/test";

test("one completed lesson counts in both pilot directions and is stored once", async ({ page }) => {
  await page.goto("/learn");
  const pilots = ["Backend .NET — основы", "Unity Developer — основы"].map((name) =>
    page.getByRole("article", { name, exact: true }),
  );
  for (const pilot of pilots) {
    await expect(pilot).toContainText(/Пройдено уроков: 0 из \d+/);
    await expect(pilot.getByRole("link", { name: "C# с нуля", exact: true })).toHaveAttribute("href", "/learn/csharp-basic");
  }
  await pilots[0].getByRole("link", { name: "C# с нуля", exact: true }).click();
  await page.getByRole("link", { name: "Первый вывод", exact: true }).click();
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  await page.getByRole("link", { name: "Сигнал", exact: true }).click();

  for (const [index, id] of ["cs-ex-001", "cs-ex-002"].entries()) {
    if (index > 0) await page.goto("/practice/" + id);
    const response = await page.request.get("/api/v1/exercises/" + id);
    expect(response.ok()).toBeTruthy();
    const { solution } = await response.json();
    const editor = page.locator(".monaco-editor .view-lines");
    await editor.click();
    await expect(page.locator(".runtime-status.online")).toBeVisible();
    const selectAll = await page.evaluate(() => navigator.userAgent.includes("Macintosh") ? "Meta+A" : "Control+A");
    await page.keyboard.press(selectAll);
    await page.keyboard.insertText(solution);
    await page.getByRole("button", { name: /Проверить$/ }).click();
    await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
    await expect(page.getByText("Попыток: 1", { exact: true })).toBeVisible();
  }

  await page.goto("/learn");
  for (const pilot of pilots) await expect(pilot).toContainText(/Пройдено уроков: 1 из \d+/);
  const records = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const opening = indexedDB.open("rdlearn-progress");
      opening.onsuccess = () => resolve(opening.result);
      opening.onerror = () => reject(opening.error);
    });
    try {
      return await new Promise<{ lessonId: string; completedAt?: number }[]>((resolve, reject) => {
        const read = database.transaction("lessonProgress").objectStore("lessonProgress").getAll();
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
    } finally {
      database.close();
    }
  });
  expect(records.filter(({ completedAt }) => completedAt !== undefined)).toEqual([
    expect.objectContaining({ lessonId: "cs-lesson-001" }),
  ]);
  expect(records).toHaveLength(1);
});
