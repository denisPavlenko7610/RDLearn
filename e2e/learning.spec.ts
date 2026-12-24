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
  // Monaco follows the browser's user agent, and Playwright WebKit reports macOS.
  const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  // insertText skips Monaco's suggestions, which can rewrite typed code.
  await page.keyboard.insertText('Console.WriteLine("READY");');
  await checkButton.click();

  await expect(page.locator(".result-state")).toHaveText("ПРОВЕРКА ПРОЙДЕНА");
  await expect(page.locator(".stdout")).toHaveText("READY");
  await expect(page.getByText("Попыток: 1")).toBeVisible();
  await expect(page.getByText("XP за задачу: 10")).toBeVisible();

  await page.getByRole("link", { name: "Следующее задание: Журнал" }).click();
  await expect(page.getByRole("heading", { name: "Журнал" })).toBeVisible();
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
  await page.locator(".monaco-editor .view-lines").click();
  await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Повторить загрузку" }),
  ).toBeVisible();
  expect(blockedRuntimeAssets).toBeGreaterThan(0);

  networkUnavailable = false;
  await page.getByRole("button", { name: "Повторить загрузку" }).click();
  await expect(page.locator(".runtime-status.online")).toBeVisible({ timeout: 180_000 });
});

test("runner startup failure offers a retry that restores the runtime", async ({
  page,
}) => {
  const runnerOrigin = "http://127.0.0.1:5174";
  await page.goto("/practice/cs-ex-001");
  await expect(page.locator("iframe.runner-frame")).toHaveCount(0);
  // A late "ready" would clear the simulated failure, so let startup finish first.
  await loadRunner(page);
  await page.evaluate((origin) => {
    const frame = document.querySelector("iframe.runner-frame");
    const event = new MessageEvent("message", {
      data: { channel: "rdlearn-runner-v2", type: "startup-failure" },
      origin,
    });
    Object.defineProperty(event, "source", { value: frame?.contentWindow });
    window.dispatchEvent(event);
  }, runnerOrigin);

  await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible();
  await page.getByRole("button", { name: "Повторить загрузку" }).click();
  await expect(page.locator(".runtime-status.online")).toBeVisible({ timeout: 180_000 });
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
      data: { channel: "rdlearn-runner-v2", type: "hello" },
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

test("lesson example runs, can be edited, and quiz explains the answer", async ({
  browser,
}) => {
  // A Russian browser must still print decimals the way the lesson shows them.
  const context = await browser.newContext({ locale: "ru-RU" });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:5173/learn/csharp-basic/cs-lesson-003");
  await expect(page.locator("iframe.runner-frame")).toHaveCount(0);

  const example = page.locator(".lesson-example").first();
  await example.getByRole("button", { name: /Запустить/ }).click();
  await expect(example.locator(".lesson-example-output")).toHaveText(
    "A7\n80\n2.5\nTrue",
    { timeout: 180_000 },
  );

  await example.getByRole("button", { name: "Изменить" }).click();
  await example.getByRole("textbox").fill("Console.WriteLine(1.5 + 1);");
  await example.getByRole("button", { name: /Запустить/ }).click();
  await expect(example.locator(".lesson-example-output")).toHaveText("2.5");

  await example.getByRole("textbox").fill('Console.WriteLine(int.Parse("12a"));');
  await example.getByRole("button", { name: /Запустить/ }).click();
  await expect(
    example.getByText("Текст не получилось превратить в число."),
  ).toBeVisible();
  await expect(example.locator(".program-error pre")).toBeHidden();
  await example.getByText("Техническое сообщение").click();
  await expect(example.locator(".program-error pre")).toContainText(
    "FormatException",
  );

  const quiz = page.locator(".lesson-quiz");
  await quiz.getByRole("button", { name: "double" }).click();
  await expect(quiz.getByText(/Не совсем/)).toBeVisible();
  await quiz.getByRole("button", { name: "string" }).click();
  await expect(quiz.getByText(/Верно/)).toBeVisible();
  await context.close();
});

test("a constant answer fails with other data and a changed data line is explained", async ({
  page,
}) => {
  const dataLine = "int energy = 95;";
  await page.route("**/api/v1/exercises/cs-ex-012", async (route) => {
    const response = await route.fetch();
    const exercise = await response.json();
    exercise.tests.push({
      id: "low",
      replace: [{ from: dataLine, to: "int energy = 10;" }],
      expectedStdout: "ECO\n",
    });
    await route.fulfill({ response, json: exercise });
  });
  await page.goto("/practice/cs-ex-012");
  const checkButton = page.getByRole("button", { name: /Проверить/ });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
  await expect(page.locator(".task-copy")).toContainText(dataLine);

  const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
  const check = async (source: string) => {
    await page.locator(".monaco-editor .view-lines").click();
    await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
    await page.keyboard.insertText(source);
    await checkButton.click();
  };
  const output = page.locator("#practice-output");

  await check(dataLine + ' Console.WriteLine("BOOST");');
  await expect(output.locator(".result-state")).toHaveText("ЕСТЬ РАСХОЖДЕНИЯ");
  await expect(output.locator(".case-result")).toContainText("int energy = 10;");
  await expect(output.locator(".case-kind")).toHaveText("Дополнительный тест: другие данные");
  await expect(page.locator(".exercise-card")).toContainText("1/2");

  await check('int energy = 96; Console.WriteLine("BOOST");');
  await expect(output.locator(".result-state")).toHaveText("ВЕРНИ ИСХОДНЫЕ ДАННЫЕ");
  await expect(output).toContainText(dataLine);
  await expect(page.locator(".exercise-card")).toContainText("Попыток: 1");

  await check(dataLine + ' Console.WriteLine(energy < 20 ? "ECO" : "BOOST");');
  await expect(output.locator(".task-passed")).toBeVisible();
  await expect(page.locator(".exercise-card")).toContainText("2/2");

  await check(dataLine + ' Console.WriteLine("ECO");');
  await expect(output.locator(".case-kind")).toHaveText("Основной тест: твой код как есть");
  await expect(output).toContainText("Дополнительные тесты не запускались");
});

// The runner is downloaded only after the learner starts working with code.
async function loadRunner(page: Page) {
  await page.locator(".monaco-editor .view-lines").click();
  await expect(page.locator(".runtime-status.online")).toBeVisible({ timeout: 180_000 });
}

async function runInPlayground(page: Page, source: string) {
  await page.locator(".monaco-editor .view-lines").click();
  const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(source);
  const runButton = page.getByRole("button", { name: /Запустить/ });
  await expect(runButton).toBeEnabled({ timeout: 180_000 });
  await runButton.click();
}

test("runner works again after endless recursion and endless output", async ({
  page,
}) => {
  await page.goto("/playground");
  const output = page.locator("#practice-output");

  await runInPlayground(page, "void Again() { Again(); } Again();");
  await expect(output).toContainText("Программа остановила среду C#");
  await runInPlayground(page, 'Console.WriteLine("alive 1");');
  await expect(output.locator(".stdout")).toHaveText("alive 1");

  await runInPlayground(page, "while (true) { Console.WriteLine(1); }");
  await expect(output).toContainText("Программа вывела слишком много текста");
  await runInPlayground(page, 'Console.WriteLine("alive 2");');
  await expect(output.locator(".stdout")).toHaveText("alive 2");
});

test("stopped and timed out checks do not complete the exercise", async ({
  browserName,
  page,
}) => {
  await page.goto("/practice/cs-ex-001");
  const checkButton = page.getByRole("button", { name: /Проверить/ });
  const state = page.locator("#practice-output .result-state");
  const saved = () =>
    page.evaluate(async () => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const opening = indexedDB.open("rdlearn-progress");
        opening.onsuccess = () => resolve(opening.result);
        opening.onerror = () => reject(opening.error);
      });
      const read = (store: string) =>
        new Promise<Record<string, unknown>[]>((resolve, reject) => {
          const reading = database.transaction(store).objectStore(store).getAll();
          reading.onsuccess = () => resolve(reading.result);
          reading.onerror = () => reject(reading.error);
        });
      const result = {
        attempts: (await read("exerciseAttempts")).map(({ status }) => status),
        completed: (await read("exerciseProgress")).filter(
          ({ completedAt }) => completedAt,
        ).length,
        events: (await read("achievementEvents")).filter(
          ({ type }) => type === "exercise-completed",
        ).length,
      };
      database.close();
      return result;
    });
  await loadRunner(page);
  const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  await page.keyboard.insertText('Console.WriteLine("READY"); while (true) { }');

  await checkButton.click();
  await page.getByRole("button", { name: /Остановить/ }).click();
  await expect(state).toHaveText("ОСТАНОВЛЕНО");
  expect(await saved()).toEqual({ attempts: [], completed: 0, events: 0 });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });

  // The timeout takes 30 real seconds and does not depend on the browser.
  if (browserName !== "chromium") return;
  await checkButton.click();
  await expect(state).toHaveText("ТАЙМ-АУТ", { timeout: 45_000 });
  await expect.poll(saved).toEqual({ attempts: ["timeout"], completed: 0, events: 0 });
  await expect(checkButton).toBeEnabled({ timeout: 180_000 });
});

test("a runner with another protocol version is reported instead of loading forever", async ({
  page,
}) => {
  await page.route("http://127.0.0.1:5174/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<script>onmessage = () => parent.postMessage({ channel: "rdlearn-runner-v1", type: "ready" }, "*")</script>`,
    }),
  );
  await page.goto("/practice/cs-ex-001");
  await page.locator(".monaco-editor .view-lines").click();
  await expect(page.getByText("Не удалось загрузить среду C#.")).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole("button", { name: /Проверить/ })).toBeDisabled();
});

test("runner connects even when the iframe load event is lost", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Load events of elements reach the document, but never the window.
    document.addEventListener(
      "load",
      (event) => {
        if (event.target instanceof HTMLIFrameElement) event.stopImmediatePropagation();
      },
      { capture: true },
    );
  });
  await page.goto("/practice/cs-ex-001");
  await loadRunner(page);
});

test("fast typing keeps every character in order", async ({ page }) => {
  await page.goto("/playground");
  const editor = page.locator(".monaco-editor .view-lines");
  await expect(page.locator("#runner-stdin")).toBeEnabled();
  await editor.click();
  const isMac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));
  await page.keyboard.press(isMac ? "Meta+A" : "Control+A");
  await page.keyboard.insertText("// ");
  // Without a pause between keys React returns older text while newer keys arrive.
  const text = "abcdefghijklmnopqrstuvwxyz0123456789".repeat(4);
  await Promise.all(
    [...text].map(async (character, index) => {
      await new Promise((resolve) => setTimeout(resolve, index * 12));
      await page.keyboard.press(character);
    }),
  );
  await expect(page.locator(".editor-footer")).toContainText(String(text.length + 3), {
    timeout: 10_000,
  });
  await expect(editor).toContainText(text, { timeout: 10_000 });
});

test("guests are offered to sign in, may refuse, and never download Firebase", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  const panel = page.locator(".cloud-account-panel");

  await page.goto("/playground");
  await expect(page.getByRole("button", { name: "Войти", exact: true })).toBeVisible();
  await expect(panel).toBeHidden();

  await page.goto("/");
  await expect(
    panel.getByRole("button", { name: "Войти через Google" }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Закрыть" }).click();
  await expect(panel).toBeHidden();

  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Каталог курсов" })).toBeVisible();
  await expect(panel).toBeHidden();
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  expect(requests.filter((url) => /firebase|googleapis|apis\.google/.test(url))).toEqual([]);
});
