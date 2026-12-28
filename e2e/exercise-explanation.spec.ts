import { expect, test } from "@playwright/test";
import { replaceSource } from "./monaco-helper";
import { readSolution } from "./solutions";

test("shows exercise explanation only after success", async ({ page }) => {
  const solution = readSolution("cs-ex-002");
  let explanation = "";
  await page.route("**/api/v1/exercises/cs-ex-002", async (route) => {
    const response = await route.fetch();
    const exercise = await response.json();
    explanation = exercise.explanation;
    await route.fulfill({ response, json: exercise });
  });

  await page.goto("/practice/cs-ex-002");
  const output = page.locator("#practice-output");
  const breakdown = output.locator(".task-explanation");
  await expect(breakdown).toHaveCount(0);

  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
  const replaceCode = async (source: string) => {
    await replaceSource(page, source);
    await checkButton.click();
  };

  await replaceCode('Console.WriteLine("NOT READY");');
  await expect(output.locator(".result-state")).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ");
  await expect(breakdown).toHaveCount(0);

  await replaceCode(solution);

  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(breakdown.locator("summary")).toHaveText("Разбор");
  await breakdown.locator("summary").click();
  await expect(breakdown).toContainText(explanation.replaceAll("`", ""));

  const progress = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const opening = indexedDB.open("rdlearn-progress");
      opening.onsuccess = () => resolve(opening.result);
      opening.onerror = () => reject(opening.error);
    });
    const record = await new Promise<Record<string, unknown> | undefined>(
      (resolve, reject) => {
        const request = database
          .transaction("exerciseProgress")
          .objectStore("exerciseProgress")
          .get("cs-ex-002");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      },
    );
    database.close();
    return record;
  });
  expect(progress).toMatchObject({ solutionViewed: false });
});
