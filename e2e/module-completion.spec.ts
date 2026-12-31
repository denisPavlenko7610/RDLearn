import { expect, test, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { replaceSource } from "./editor-helper";
import { readSolution } from "./solutions";

type BrowserDiagnostics = {
  console: {
    type: string;
    text: string;
    location: { url: string; lineNumber: number; columnNumber: number };
  }[];
  pageErrors: { name: string; message: string; stack?: string }[];
  workers: { url: string; closed: boolean }[];
  failedRequests: { method: string; url: string; error?: string }[];
  httpErrors: { status: number; url: string }[];
};

const diagnosticsByPage = new WeakMap<Page, BrowserDiagnostics>();

test.beforeEach(({ page }) => {
  const diagnostics: BrowserDiagnostics = {
    console: [],
    pageErrors: [],
    workers: [],
    failedRequests: [],
    httpErrors: [],
  };
  diagnosticsByPage.set(page, diagnostics);
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      diagnostics.console.push({
        type: message.type(),
        text: message.text(),
        location: message.location(),
      });
    }
  });
  page.on("pageerror", (error) => {
    diagnostics.pageErrors.push({
      name: error.name,
      message: error.message,
      ...(error.stack ? { stack: error.stack } : {}),
    });
  });
  page.on("worker", (worker) => {
    const record = { url: worker.url(), closed: false };
    diagnostics.workers.push(record);
    worker.on("close", () => {
      record.closed = true;
    });
  });
  page.on("requestfailed", (request) => {
    diagnostics.failedRequests.push({
      method: request.method(),
      url: request.url(),
      ...(request.failure()?.errorText
        ? { error: request.failure()?.errorText }
        : {}),
    });
  });
  page.on("response", (response) => {
    if (response.status() >= 400) {
      diagnostics.httpErrors.push({
        status: response.status(),
        url: response.url(),
      });
    }
  });
});

test.afterEach(async ({ page }, testInfo) => {
  const diagnostics = diagnosticsByPage.get(page);
  if (diagnostics) {
    const diagnosticsPath = testInfo.outputPath("browser-diagnostics.json");
    await writeFile(diagnosticsPath, JSON.stringify(diagnostics, null, 2));
    await testInfo.attach("browser-diagnostics", {
      path: diagnosticsPath,
      contentType: "application/json",
    });
  }
});

test("shows module summary after the module is completed", async ({ page }) => {
  const solution = readSolution("cs-ex-008");
  let moduleExercises: { id: string; revision: number }[] = [];
  await page.route("**/api/v1/exercises/cs-ex-008", async (route) => {
    const response = await route.fetch();
    const exercise = await response.json();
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
  await expect(checkButton).toBeEnabled({ timeout: 360_000 });
  await replaceSource(page, solution);
  await checkButton.click();

  await expect(output.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(page.locator(".achievement-announcement")).toContainText(
    "Первый модуль",
    { timeout: 15_000 },
  );
  await expect(summary.getByRole("heading", { level: 3 })).toHaveText(
    "Итоги модуля «Основы C#»",
  );
  await expect(summary).toContainText(
    "Терминал отвечает, зажигается первый перрон",
  );
  await expect(summary).toContainText("вывод");
  await expect(output.locator(".task-passed")).toContainText(
    "модуль пройден +50",
  );
  await expect(output.locator(".result-next, .pause-offer a")).toHaveAttribute(
    "href",
    "/learn/csharp-basic/comparisons",
  );
  const support = output.locator(".support-offer");
  await expect(support).toContainText("RDLearn бесплатный");
  await expect(
    output.locator(".result-next ~ .support-offer, .pause-offer ~ .support-offer"),
  ).toHaveCount(1);
  const scene = page.getByRole("dialog", {
    name: "Сцена после модуля «Основы C#»",
  });
  await expect(scene).toContainText("На первом перроне зажигается свет.");
  await expect(summary).toBeVisible();
  await expect(output.locator(".task-passed")).toBeVisible();
  await scene.getByRole("button", { name: "Дальше" }).click();
  await expect(scene).toContainText("Видишь кафе Сэма у первого перрона?");
  await page.keyboard.press("Escape");
  await expect(scene).toHaveCount(0);
  await expect(output).toBeFocused();

  const sam = output.getByRole("region", {name: "Перерыв у Сэма"});
  await expect(sam.getByRole("button", {name: "Пропустить"})).toBeVisible();
  await sam.getByRole("button", {name: "Собрать заказ"}).press("Enter");
  const checkOrder = sam.getByRole("button", {name: "Проверить заказ"});
  await expect(checkOrder).toBeDisabled();
  for (const [cup, tray] of [
      ["180", "В заказ"],
      ["120.5", "В запас"],
      ["250", "В запас"],
      ["90.5", "В запас"],
  ]) {
      await sam.getByRole("group", {name: cup, exact: true}).getByRole("radio", {name: tray}).press("Space");
  }
  await checkOrder.press("Enter");
  await expect(sam.getByRole("status")).toContainText("Чашек на другом подносе: 1");
  await sam.getByRole("group", {name: "250", exact: true}).getByRole("radio", {name: "В заказ"}).press("Space");
  await checkOrder.press("Enter");
  await expect(sam.getByRole("status")).toHaveText("Заказ собран. Сэм забирает поднос.");

  await support.getByRole("button", { name: "Не сейчас" }).click();
  await expect(support).toHaveCount(0);
  await expect(output).toBeFocused();

  const shiftCard = output.locator(".module-completion-card");
  await expect(shiftCard).toBeVisible();
  const traineeName =
    "Стажёр с очень длинным именем, которое должно уместиться на изображении";
  await shiftCard
    .getByRole("textbox", { name: "Имя на карточке (необязательно)" })
    .fill(traineeName);
  await page.context().setOffline(true);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    shiftCard.getByRole("button", { name: "Скачать PNG" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("rdlearn-awakening.png");
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  const png = await readFile(downloadPath!);
  expect(png.subarray(0, 8)).toEqual(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  );
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(675);
  const storedSettings = await page.evaluate(async () => {
    const request = indexedDB.open("rdlearn-progress");
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("settings", "readonly");
    const values = await new Promise<unknown[]>((resolve, reject) => {
      const read = transaction.objectStore("settings").getAll();
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    database.close();
    return values;
  });
  expect(JSON.stringify(storedSettings)).not.toContain(traineeName);
  await page.context().setOffline(false);

  await page.reload();
  await expect(checkButton).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keeps the final scene message as plain text in local settings", async ({
  page,
}) => {
  const solution = readSolution("cs-ex-043");
  await page.route("**/api/v1/exercises/cs-ex-043", async (route) => {
    const response = await route.fetch();
    const exercise = await response.json();
    exercise.module.exercises = [
      { id: exercise.id, revision: exercise.revision },
    ];
    await route.fulfill({ response, json: exercise });
  });

  await page.goto("/practice/cs-ex-043");
  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 360_000 });
  await replaceSource(page, solution);
  await checkButton.click();

  await expect(page.locator(".module-completion")).toHaveCount(1, {
    timeout: 360_000,
  });
  const scene = page.getByRole("dialog", {
    name: "Сцена после модуля «Исключения, LINQ и проект»",
  });
  await expect(scene).toBeVisible();
  for (let index = 0; index < 6; index += 1) {
    await scene.getByRole("button", { name: "Дальше" }).click();
  }
  await expect(scene).toContainText(
    "Завтра придёт новый стажёр. Что ему сказать?",
    { timeout: 360_000 },
  );
  const message = '<img src=x onerror="alert(1)">';
  const input = scene.getByRole("textbox");
  await expect(input).toHaveAttribute("maxlength", "200");
  await input.fill(message);
  await expect(scene.locator(".module-scene-learner-line")).toHaveText(message);
  await expect(scene.locator("img")).toHaveCount(0);

  const readSavedMessage = () =>
    page.evaluate(async () => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const opening = indexedDB.open("rdlearn-progress");
        opening.onsuccess = () => resolve(opening.result);
        opening.onerror = () => reject(opening.error);
      });
      const transaction = database.transaction("settings", "readonly");
      const request = transaction
        .objectStore("settings")
        .get("module-completion.next-trainee-message");
      const value = await new Promise<unknown>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result?.value);
        request.onerror = () => reject(request.error);
      });
      database.close();
      return value;
    });
  await expect.poll(readSavedMessage).toBe(message);

  await scene.getByRole("button", { name: "Пропустить" }).click();
  await expect(scene).toHaveCount(0);
  await page.reload();
  await expect(checkButton).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(readSavedMessage).toBe(message);
});
