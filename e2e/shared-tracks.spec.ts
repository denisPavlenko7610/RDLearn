import { expect, test } from "@playwright/test";
import { openDirection } from "./direction-card";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

test("one completed lesson counts in both pilot directions and is stored once", async ({ page }) => {
  const directions = ["C# / .NET-разработчик", "Unity-разработчик"];
  const progress = page.getByRole("region", { name: "Прогресс направления" });
  for (const title of directions) {
    const route = await openDirection(page, title);
    await expect(progress).toContainText(/Пройдено уроков: 0 из \d+/);
    await expect(route.getByRole("link", { name: "C#: основы", exact: true })).toHaveAttribute("href", "/learn/csharp-basic");
  }
  await page.getByRole("link", { name: "C#: основы", exact: true }).click();
  await page.getByRole("link", { name: "Вывод в консоль: Console.WriteLine", exact: true }).click();
  await page.getByRole("button", { name: "Показать урок целиком" }).click();
  await page.getByRole("link", { name: "Сигнал", exact: true }).click();

  for (const [index, id] of ["cs-ex-001", "cs-ex-002"].entries()) {
    if (index > 0) await page.goto("/practice/" + id);
    // The runner loads only after the editor gets focus.
    await page.locator(".monaco-editor .view-lines").click();
    await expect(page.locator(".runtime-status.online")).toBeVisible();
    await replaceSource(page, readSolution(id));
    await page.getByRole("button", { name: /Проверить$/ }).click();
    await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
    await expect(page.getByText("Попыток: 1", { exact: true })).toBeVisible();
  }

  for (const title of directions) {
    await openDirection(page, title);
    await expect(progress).toContainText(/Пройдено уроков: 1 из \d+/);
  }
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
