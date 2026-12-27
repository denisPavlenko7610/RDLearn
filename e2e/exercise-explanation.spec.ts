import { expect, test } from "@playwright/test";

test("shows exercise explanation only after success", async ({ page }) => {
  let solution = "";
  let explanation = "";
  await page.route("**/api/v1/exercises/cs-ex-002", async (route) => {
    const response = await route.fetch();
    const exercise = await response.json();
    solution = exercise.solution;
    explanation = exercise.explanation;
    await route.fulfill({ response, json: exercise });
  });

  await page.goto("/practice/cs-ex-002");
  const output = page.locator("#practice-output");
  const breakdown = output.locator(".compare-solution");
  await expect(breakdown).toHaveCount(0);

  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
  const editor = page.locator(".monaco-editor .view-lines");
  const isMac = await page.evaluate(() =>
    navigator.userAgent.includes("Macintosh"),
  );
  const replaceCode = async (source: string) => {
    await editor.click();
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(source);
    await checkButton.click();
  };

  await replaceCode('Console.WriteLine("NOT READY");');
  await expect(output.locator(".result-state")).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ");
  await expect(breakdown).toHaveCount(0);

  await replaceCode(solution);

  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(breakdown.locator("summary")).toHaveText("Как решили мы");
  await expect(breakdown.locator("pre code")).toHaveText(solution);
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