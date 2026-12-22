import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

type ProgressRecords = Record<string, Array<Record<string, unknown>>>;

async function writeProgressStores(page: Page, records: ProgressRecords) {
  await page.evaluate(async (records) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("rdlearn-progress");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const storeNames = Object.keys(records);
    const transaction = database.transaction(storeNames, "readwrite");
    const completed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });

    for (const name of storeNames) {
      const store = transaction.objectStore(name);
      store.clear();
      for (const record of records[name]) store.put(record);
    }

    await completed;
    database.close();
  }, records);
}

async function readProgressStores(page: Page, storeNames: string[]) {
  return page.evaluate(async (storeNames) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("rdlearn-progress");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction(storeNames, "readonly");
    const completed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    const records = await Promise.all(
      storeNames.map(
        (name) =>
          new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
            const request = transaction.objectStore(name).getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          }),
      ),
    );

    await completed;
    database.close();
    return Object.fromEntries(
      storeNames.map((name, index) => [name, records[index]]),
    );
  }, storeNames);
}

async function tabTo(page: Page, target: Locator) {
  await target.waitFor({ state: "visible" });
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (
      await target.evaluate((element) => element === document.activeElement)
    ) {
      await expect(target).toHaveCSS("outline-style", "solid");
      return;
    }
    await page.keyboard.press("Tab");
  }

  throw new Error("Keyboard navigation did not reach the expected control.");
}

test("learner completes the first C# exercise in the browser runtime", async ({
  page,
}) => {
  await page.goto("/learn");
  await page.locator('a[href="/learn/csharp-basic"]').click();
  await expect(page.getByRole("heading", { name: "C# с нуля" })).toBeVisible();

  await page.getByRole("link", { name: "Первый вывод" }).click();
  await expect(
    page.getByRole("heading", { name: "Первый вывод" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Сигнал", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Сигнал" })).toBeVisible();

  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
  const editor = page.locator(".monaco-editor .view-lines");
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press("Control+A");
  // insertText skips Monaco's suggestions, which can rewrite typed code.
  await page.keyboard.insertText('Console.WriteLine("READY");');
  await checkButton.click();

  await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(page.locator(".stdout")).toHaveText("READY");
  await expect(page.getByText("Попыток: 1")).toBeVisible();
  await expect(page.getByText("XP за задачу: 10")).toBeVisible();
});

test("deep links open directly and survive reload", async ({ page }) => {
  const routes = [
    { path: "/learn", heading: "Каталог курсов" },
    { path: "/learn/csharp-basic", heading: "C# с нуля" },
    {
      path: "/learn/csharp-basic/cs-lesson-001",
      heading: "Первый вывод",
    },
    { path: "/practice/cs-ex-001", heading: "Сигнал" },
  ];

  for (const route of routes) {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: route.heading, exact: true }),
    ).toBeVisible();

    const reloadResponse = await page.reload();
    expect([200, 304]).toContain(reloadResponse?.status());
    await expect(
      page.getByRole("heading", { name: route.heading, exact: true }),
    ).toBeVisible();
  }
});

test("keyboard navigation keeps visible focus through learning controls", async ({
  page,
}, testInfo) => {
  const isWebKit = testInfo.project.name === "webkit";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(isWebKit ? "/practice/cs-ex-001" : "/learn/csharp-basic");

  if (!isWebKit) {
    const catalogLink = page.getByRole("link", {
      name: "Каталог курсов",
      exact: true,
    });
    await tabTo(page, catalogLink);
    const lessonLink = page.getByRole("link", {
      name: "Первый вывод",
      exact: true,
    });
    await tabTo(page, lessonLink);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Первый вывод", exact: true }),
    ).toBeVisible();

    const exerciseLink = page.getByRole("link", {
      name: "Сигнал",
      exact: true,
    });
    await tabTo(page, exerciseLink);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Сигнал", exact: true }),
    ).toBeVisible();
  }

  const codePanel = page.getByRole("button", { name: "Код", exact: true });
  await tabTo(page, codePanel);
  await page.keyboard.press("Enter");
  await expect(codePanel).toHaveAttribute("aria-pressed", "true");
  await expect(codePanel).toBeFocused();

  const resultPanel = page.getByRole("button", {
    name: "Результат",
    exact: true,
  });
  await tabTo(page, resultPanel);
  await page.keyboard.press("Enter");
  await expect(resultPanel).toHaveAttribute("aria-pressed", "true");
  await expect(resultPanel).toBeFocused();
});

test("reduced motion preference minimizes interface animations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/learn");
  await page.evaluate(() => {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.style.transitionDuration = "2s";
    document.body.append(spinner);
  });

  const normalMotionDurations = await page
    .locator(".spinner")
    .evaluate((spinner) => {
      const style = getComputedStyle(spinner);
      return {
        animation: style.animationDuration,
        transition: style.transitionDuration,
      };
    });
  expect(normalMotionDurations.animation).toBe("0.7s");
  expect(normalMotionDurations.transition).toBe("2s");

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedAnimation = await page
    .locator(".spinner")
    .evaluate((spinner) => {
      const style = getComputedStyle(spinner);
      return {
        duration: Number.parseFloat(style.animationDuration),
        iterations: style.animationIterationCount,
        transition: Number.parseFloat(style.transitionDuration),
      };
    });
  expect(reducedAnimation.duration).toBeLessThan(0.001);
  expect(reducedAnimation.iterations).toBe("1");
  expect(reducedAnimation.transition).toBeLessThan(0.001);
});

test("runner reports a network failure and recovers when runtime assets return", async ({
  browserName,
  context,
  page,
}) => {
  test.skip(
    browserName !== "chromium",
    "Firefox and WebKit do not reliably surface aborted WebAssembly worker requests",
  );
  let networkUnavailable = true;
  let blockedRuntimeAssets = 0;
  await context.route("http://127.0.0.1:5174/**", async (route) => {
    const url = new URL(route.request().url());
    if (/\.(wasm|dll|dat)$/i.test(url.pathname) && networkUnavailable) {
      blockedRuntimeAssets += 1;
      await route.abort("internetdisconnected");
      return;
    }
    await route.continue();
  });

  await page.goto("/practice/cs-ex-001");
  await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Повторить загрузку" }),
  ).toBeVisible();
  expect(blockedRuntimeAssets).toBeGreaterThan(0);

  networkUnavailable = false;
  await page.getByRole("button", { name: "Повторить загрузку" }).click();
  await expect(page.getByRole("button", { name: /Проверить/ })).toBeEnabled({
    timeout: 180_000,
  });
});

test("runner startup failure offers a retry that restores the runtime", async ({
  page,
}) => {
  const runnerOrigin = "http://127.0.0.1:5174";
  await page.goto("/practice/cs-ex-001");
  await expect(page.locator("iframe.runner-frame")).toBeAttached();
  // A late "ready" would clear the simulated failure, so let startup finish first.
  await expect(page.getByRole("button", { name: /Проверить/ })).toBeEnabled({
    timeout: 180_000,
  });
  await page.evaluate((origin) => {
    const frame = document.querySelector("iframe.runner-frame");
    const event = new MessageEvent("message", {
      data: { channel: "rdlearn-runner-v1", type: "startup-failure" },
      origin,
    });
    Object.defineProperty(event, "source", { value: frame?.contentWindow });
    window.dispatchEvent(event);
  }, runnerOrigin);

  await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible();
  await page.getByRole("button", { name: "Повторить загрузку" }).click();
  await expect(page.getByRole("button", { name: /Проверить/ })).toBeEnabled({
    timeout: 180_000,
  });
});

test("progress export can be restored with all browser records intact", async ({
  page,
}) => {
  const backupRecords: ProgressRecords = {
    lessonProgress: [
      {
        lessonId: "cs-lesson-001",
        contentRevision: 1,
        lastOpenedAt: 100,
        completedAt: 101,
      },
    ],
    exerciseProgress: [
      {
        exerciseId: "cs-ex-001",
        contentRevision: 1,
        attempts: 2,
        solutionViewed: false,
        completedAt: 102,
        completedRevision: 1,
        completionSource: "checked",
        bestResult: { passedTests: 2, totalTests: 2 },
      },
    ],
    exerciseAttempts: [
      {
        requestId: "e2e-request-1",
        exerciseId: "cs-ex-001",
        contentRevision: 1,
        recordedAt: 103,
        status: "passed",
        testResult: { passedTests: 2, totalTests: 2 },
      },
    ],
    drafts: [
      {
        exerciseId: "cs-ex-001",
        contentRevision: 1,
        source: 'Console.WriteLine("backup");',
        updatedAt: 104,
      },
    ],
    bookmarks: [
      { targetType: "exercise", targetId: "cs-ex-001", createdAt: 105 },
    ],
    settings: [{ key: "theme", value: "dark" }],
    achievementEvents: [
      {
        type: "exercise-completed",
        objectId: "cs-ex-001",
        occurredAt: 107,
        xp: 10,
      },
      { type: "first-run", objectId: "app", occurredAt: 106, xp: 0 },
    ],
    metadata: [{ key: "e2e-backup", value: { nested: true, count: 2 } }],
  };
  const storeNames = Object.keys(backupRecords);
  const emptyRecords = Object.fromEntries(storeNames.map((name) => [name, []]));

  await page.goto("/");
  await page.getByRole("button", { name: "Скачать прогресс JSON" }).waitFor();
  await writeProgressStores(page, backupRecords);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать прогресс JSON" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Progress export was not saved.");

  const exported = JSON.parse(await readFile(downloadPath, "utf8")) as {
    schemaVersion: number;
    exportedAt: string;
    records: ProgressRecords;
  };
  expect(exported.schemaVersion).toBe(1);
  expect(exported.records).toEqual(backupRecords);

  await writeProgressStores(page, emptyRecords);
  const importFile = page.locator("#progress-import-file");
  await importFile.setInputFiles(downloadPath);
  await expect(
    page.getByRole("heading", { name: "Сравнение с данными в этом браузере" }),
  ).toBeVisible();
  await expect(page.locator(".progress-import__preview tbody tr")).toHaveCount(
    8,
  );
  expect(await readProgressStores(page, storeNames)).toEqual(emptyRecords);

  await page
    .getByRole("button", { name: "Заменить все локальные данные" })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Замена удалит все локальные записи прогресса",
  );
  await page.getByRole("button", { name: "Подтвердить замену" }).click();
  await expect(
    page.locator(".progress-import").getByRole("status"),
  ).toContainText("Локальные данные заменены резервной копией");
  expect(await readProgressStores(page, storeNames)).toEqual(exported.records);
});

test("runner ignores parent messages carrying a third-party origin", async ({
  page,
}) => {
  await page.goto("/");
  const runnerUrl = "http://127.0.0.1:5174/";
  const runnerNavigation = page.waitForEvent(
    "framenavigated",
    (frame) => frame.url() === runnerUrl,
  );

  await page.evaluate((runnerUrl) => {
    document.body.dataset.runnerMessages = "[]";
    window.addEventListener("message", (event) => {
      if (event.origin !== "http://127.0.0.1:5174") return;
      const messages = JSON.parse(
        document.body.dataset.runnerMessages ?? "[]",
      ) as unknown[];
      messages.push(event.data);
      document.body.dataset.runnerMessages = JSON.stringify(messages);
    });

    const runner = document.createElement("iframe");
    runner.id = "runner-origin-test";
    runner.src = runnerUrl;
    document.body.append(runner);
  }, runnerUrl);

  const runnerFrame = await runnerNavigation;
  await runnerFrame.waitForLoadState();
  await runnerFrame.evaluate(() => {
    const message = new MessageEvent("message", {
      data: { channel: "rdlearn-runner-v1", type: "hello" },
      origin: "http://127.0.0.1:5175",
    });
    Object.defineProperty(message, "source", { value: window.parent });
    window.dispatchEvent(message);
  });

  await page.waitForTimeout(250);
  expect(await page.locator("body").getAttribute("data-runner-messages")).toBe(
    "[]",
  );
});

test("playground runs the starter and the learner's own program", async ({
  page,
}) => {
  await page.goto("/playground");
  const runButton = page.getByRole("button", { name: /Запустить/ });
  await expect(runButton).toBeEnabled({ timeout: 180_000 });
  await expect(page.getByRole("button", { name: /Проверить/ })).toHaveCount(0);

  await runButton.click();
  await expect(page.locator(".stdout")).toHaveText("Hello, RDLearn!");

  await page.locator(".monaco-editor .view-lines").click();
  // Monaco follows the browser's user agent, and Playwright WebKit reports macOS.
  const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(
    'Console.Write("Сумма: "); Console.WriteLine(19 + 23);',
  );
  await runButton.click();
  await expect(page.locator(".stdout")).toHaveText("Сумма: 42");
});
