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
    exercise.purpose = "Проверить, что программа выводит нужный сигнал.";
    exercise.hints = ["Сравни текст в условии с тем, что выводит программа."];
    await route.fulfill({ response, json: exercise });
  });

  await page.goto("/practice/cs-ex-002");
  const output = page.locator("#practice-output");
  const breakdown = output.locator(".task-explanation");
  await expect(breakdown).toHaveCount(0);

  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
  const helpButton = page.getByRole("button", { name: "Помоги разобраться" });
  const replaceCode = async (source: string) => {
    await replaceSource(page, source);
    await checkButton.click();
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await replaceCode('Console.WriteLine("NOT READY");');
    await expect(output.locator(".result-state")).toHaveText(
      "ЕСТЬ РАСХОЖДЕНИЯ",
    );
    if (attempt < 2) await expect(helpButton).toHaveCount(0);
  }
  await expect(helpButton).toBeVisible();
  await expect(breakdown).toHaveCount(0);
  await helpButton.click();

  const guidedHelp = output.locator(".struggle-help");
  await expect(guidedHelp).toContainText(
    "Проверить, что программа выводит нужный сигнал.",
  );
  await guidedHelp
    .getByRole("button", { name: "Посмотреть место ошибки" })
    .click();
  await expect(guidedHelp).toContainText(
    "Первое расхождение в выводе — строка 1.",
  );
  await guidedHelp
    .getByRole("button", { name: "Перейти к следующей подсказке" })
    .click();
  await guidedHelp
    .getByRole("button", { name: "Открыть следующую подсказку" })
    .click();
  await expect(page.locator(".task-help ol li")).toContainText(
    "Сравни текст в условии с тем, что выводит программа.",
  );
  await expect(guidedHelp).toContainText(
    "Разбор появится после успешной проверки",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await guidedHelp
    .getByRole("button", { name: "Начать заново с пустого кода" })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (
          window as unknown as { monaco: typeof import("monaco-editor") }
        ).monaco.editor
          .getEditors()[0]
          ?.getValue(),
      ),
    )
    .toBe("");

  await replaceCode(solution);

  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(breakdown.locator("summary")).toHaveText("Разбор");
  await breakdown.locator("summary").click();
  await expect(breakdown).toContainText(explanation.replaceAll("`", ""));
  const rebuildButton = breakdown.getByRole("button", {
    name: "Начать заново с пустого кода",
  });
  await expect(rebuildButton).toBeVisible();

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

  page.once("dialog", (dialog) => dialog.accept());
  await rebuildButton.click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (
          window as unknown as { monaco: typeof import("monaco-editor") }
        ).monaco.editor
          .getEditors()[0]
          ?.getValue(),
      ),
    )
    .toBe("");
});
