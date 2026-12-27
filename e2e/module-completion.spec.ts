import { expect, test } from "@playwright/test";

test("shows module summary after the module is completed", async ({ page }) => {
  let solution = "";
  let moduleExercises: { id: string; revision: number }[] = [];
  await page.route("**/api/v1/exercises/cs-ex-008", async (route) => {
    const response = await route.fetch();
    const exercise = await response.json();
    solution = exercise.solution;
    moduleExercises = exercise.module.exercises;
    await route.fulfill({ response, json: exercise });
  });

  await page.goto("/practice/cs-ex-008");
  const output = page.locator("#practice-output");
  const summary = output.locator(".module-completion");
  await expect(summary).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Проверить/ })).toBeVisible();

  await page.evaluate(async (exercises) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const opening = indexedDB.open("rdlearn-progress");
      opening.onsuccess = () => resolve(opening.result);
      opening.onerror = () => reject(opening.error);
    });
    const transaction = database.transaction("exerciseProgress", "readwrite");
    const store = transaction.objectStore("exerciseProgress");
    for (const exercise of exercises.filter(({ id }) => id !== "cs-ex-008")) {
      store.put({
        exerciseId: exercise.id,
        contentRevision: exercise.revision,
        attempts: 1,
        solutionViewed: false,
        completedAt: Date.now(),
        completedRevision: exercise.revision,
        completionSource: "checked",
      });
    }
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  }, moduleExercises);

  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
  const editor = page.locator(".monaco-editor .view-lines");
  const isMac = await page.evaluate(() =>
    navigator.userAgent.includes("Macintosh"),
  );
  await editor.click();
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(solution);
  await checkButton.click();

  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(
    summary.getByRole("heading", { level: 3 }),
  ).toHaveText("Итоги модуля «Пробуждение»");
  await expect(summary).toContainText("Терминал отвечает, батареи посчитаны");
  await expect(summary).toContainText("вывод");
  await expect(output.locator(".task-passed")).toContainText("модуль пройден +50");
  await expect(output.locator(".result-next, .pause-offer a")).toHaveAttribute(
    "href",
    "/learn/csharp-basic/cs-lesson-005",
  );
});